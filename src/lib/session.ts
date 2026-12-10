import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Session, User } from "@prisma/client";
import { recordAudit } from "./audit";
import { randomToken, sha256Hex, signToken, verifySignedToken } from "./crypto";
import { prisma } from "./db";
import { secureCookies } from "./env";
import { clientIpFromHeaders, hashIp } from "./privacy";
import { describeUserAgent } from "./user-agent";

export const SESSION_COOKIE = "oz_session";
export const MFA_COOKIE = "oz_mfa";

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MFA_TTL_MS = 10 * 60 * 1000;
const LAST_SEEN_TOUCH_MS = 5 * 60 * 1000;

export type LoginMethod = "password" | "otp" | "github" | "passkey";

export type AuthContext = {
  user: User;
  session: Session;
};

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: secureCookies(),
    path: "/",
    maxAge,
  };
}

/** Shared options for short-lived flow cookies (WebAuthn, OAuth state). */
export function flowCookieOptions(maxAge: number) {
  return cookieOptions(maxAge);
}

export async function clearAuthCookies(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, "", cookieOptions(0));
  store.set(MFA_COOKIE, "", cookieOptions(0));
}

export async function issueSession(
  userId: string,
  request: Request,
): Promise<string> {
  const token = randomToken(32);
  const now = new Date();

  await prisma.session.create({
    data: {
      userId,
      tokenHash: sha256Hex(token),
      deviceLabel: describeUserAgent(request.headers.get("user-agent")),
      ipHash: hashIp(clientIpFromHeaders(request.headers)),
      createdAt: now,
      lastSeenAt: now,
      expiresAt: new Date(now.getTime() + SESSION_TTL_MS),
    },
  });

  const store = await cookies();
  store.set(
    SESSION_COOKIE,
    token,
    cookieOptions(Math.floor(SESSION_TTL_MS / 1000)),
  );

  // Opportunistic cleanup; no request depends on it.
  void prisma.session
    .deleteMany({ where: { expiresAt: { lt: now } } })
    .catch(() => undefined);
  void prisma.emailOtp
    .deleteMany({
      where: { expiresAt: { lt: new Date(now.getTime() - 24 * 60 * 60 * 1000) } },
    })
    .catch(() => undefined);

  return token;
}

/**
 * Called after any primary factor succeeds. If TOTP is enabled, returns an
 * MFA challenge instead of a session. TOTP is required for every method.
 */
export async function startPrimaryAuth(
  user: User,
  request: Request,
  method: LoginMethod,
): Promise<{ mfa: boolean }> {
  if (user.totpEnabledAt) {
    await recordAudit({
      event: "mfa_challenge",
      userId: user.id,
      request,
      metadata: { method },
    });

    const ticket = signToken(
      { purpose: "mfa", uid: user.id, method },
      MFA_TTL_MS,
    );
    const store = await cookies();
    store.set(
      MFA_COOKIE,
      ticket,
      cookieOptions(Math.floor(MFA_TTL_MS / 1000)),
    );
    return { mfa: true };
  }

  await issueSession(user.id, request);
  await recordAudit({
    event: "login_success",
    userId: user.id,
    request,
    metadata: { method },
  });
  return { mfa: false };
}

export async function readMfaTicket(): Promise<{
  userId: string;
  method: string;
} | null> {
  const store = await cookies();
  const token = store.get(MFA_COOKIE)?.value;
  const payload = verifySignedToken<{ uid?: string; method?: string }>(
    token,
    "mfa",
  );
  if (!payload?.uid) return null;
  return {
    userId: payload.uid,
    method: typeof payload.method === "string" ? payload.method : "unknown",
  };
}

export async function clearMfaTicket(): Promise<void> {
  const store = await cookies();
  store.set(MFA_COOKIE, "", cookieOptions(0));
}

export async function completeMfa(
  userId: string,
  method: string,
  request: Request,
): Promise<void> {
  await issueSession(userId, request);
  await clearMfaTicket();
  await recordAudit({
    event: "login_success",
    userId,
    request,
    metadata: { method, secondFactor: "totp" },
  });
}

export async function getAuthContext(): Promise<AuthContext | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: sha256Hex(token) },
    include: { user: true },
  });

  if (
    !session ||
    session.revokedAt ||
    session.expiresAt.getTime() <= Date.now() ||
    session.user.disabledAt
  ) {
    return null;
  }

  if (Date.now() - session.lastSeenAt.getTime() > LAST_SEEN_TOUCH_MS) {
    void prisma.session
      .update({
        where: { id: session.id },
        data: { lastSeenAt: new Date() },
      })
      .catch(() => undefined);
  }

  return { user: session.user, session };
}

export async function requireUser(): Promise<AuthContext> {
  const auth = await getAuthContext();
  if (!auth) redirect("/login");
  return auth;
}

export async function requireAdmin(): Promise<AuthContext> {
  const auth = await requireUser();
  if (auth.user.role !== "ADMIN") redirect("/dashboard");
  return auth;
}

export async function signOutCurrentSession(request?: Request): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;

  if (token) {
    const session = await prisma.session.findUnique({
      where: { tokenHash: sha256Hex(token) },
      select: { id: true, userId: true, revokedAt: true },
    });

    if (session && !session.revokedAt) {
      await prisma.session.update({
        where: { id: session.id },
        data: { revokedAt: new Date() },
      });
      await recordAudit({
        event: "logout",
        userId: session.userId,
        request,
      });
    }
  }

  store.set(SESSION_COOKIE, "", cookieOptions(0));
}

export async function revokeSessionById(
  userId: string,
  sessionId: string,
): Promise<boolean> {
  const result = await prisma.session.updateMany({
    where: { id: sessionId, userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  return result.count > 0;
}

export async function revokeOtherSessions(
  userId: string,
  currentSessionId: string,
): Promise<number> {
  const result = await prisma.session.updateMany({
    where: {
      userId,
      revokedAt: null,
      id: { not: currentSessionId },
    },
    data: { revokedAt: new Date() },
  });
  return result.count;
}

export function listActiveSessions(userId: string) {
  return prisma.session.findMany({
    where: {
      userId,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { lastSeenAt: "desc" },
  });
}
