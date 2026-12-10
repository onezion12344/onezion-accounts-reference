import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import type { User } from "@prisma/client";
import { safeRoute } from "@/lib/api";
import { recordAudit } from "@/lib/audit";
import { timingSafeEqualString, verifySignedToken } from "@/lib/crypto";
import { prisma } from "@/lib/db";
import { appUrl, githubEnabled, isAdminEmail } from "@/lib/env";
import {
  exchangeGithubCode,
  fetchGithubIdentity,
  OAUTH_STATE_COOKIE,
} from "@/lib/github";
import { flowCookieOptions, startPrimaryAuth } from "@/lib/session";

function loginRedirect(error?: string): NextResponse {
  const url = new URL("/login", appUrl());
  if (error) url.searchParams.set("error", error);
  return NextResponse.redirect(url);
}

export async function GET(request: NextRequest) {
  return safeRoute(async () => {
    if (!githubEnabled()) return loginRedirect("github_unavailable");

    const url = new URL(request.url);
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");

    const store = await cookies();
    const stateToken = store.get(OAUTH_STATE_COOKIE)?.value;
    store.set(OAUTH_STATE_COOKIE, "", flowCookieOptions(0));

    const statePayload = verifySignedToken<{ state?: string }>(
      stateToken,
      "oauth-state",
    );

    if (
      !code ||
      !state ||
      !statePayload?.state ||
      !timingSafeEqualString(state, statePayload.state)
    ) {
      return loginRedirect("github_state");
    }

    try {
      const accessToken = await exchangeGithubCode(code);
      const identity = await fetchGithubIdentity(accessToken);

      let user: User | null = null;

      const linked = await prisma.githubAccount.findUnique({
        where: { githubId: identity.githubId },
        include: { user: true },
      });

      if (linked) {
        user = linked.user;
      } else {
        const byEmail = await prisma.user.findUnique({
          where: { email: identity.email },
        });

        if (byEmail) {
          user = byEmail;
          await prisma.githubAccount.create({
            data: {
              userId: byEmail.id,
              githubId: identity.githubId,
              login: identity.login,
            },
          });
        } else {
          user = await prisma.user.create({
            data: {
              email: identity.email,
              emailVerifiedAt: new Date(),
              displayName: identity.displayName,
              role: isAdminEmail(identity.email) ? "ADMIN" : "USER",
              githubAccount: {
                create: {
                  githubId: identity.githubId,
                  login: identity.login,
                },
              },
            },
          });
          await recordAudit({
            event: "signup",
            userId: user.id,
            request,
            metadata: { method: "github", stage: "completed" },
          });
        }
      }

      if (user.disabledAt) return loginRedirect("account_unavailable");

      if (!user.emailVerifiedAt) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: { emailVerifiedAt: new Date() },
        });
      }

      const result = await startPrimaryAuth(user, request, "github");
      return NextResponse.redirect(
        new URL(result.mfa ? "/login/mfa" : "/dashboard", appUrl()),
      );
    } catch (error) {
      console.error(
        "[github] callback failed:",
        error instanceof Error ? error.message : "unknown error",
      );
      return loginRedirect("github");
    }
  });
}
