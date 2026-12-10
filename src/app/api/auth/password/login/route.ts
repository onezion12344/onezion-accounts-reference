import { NextRequest } from "next/server";
import {
  apiError,
  assertSameOrigin,
  json,
  readJson,
  safeRoute,
} from "@/lib/api";
import { recordAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import {
  DUMMY_PASSWORD_HASH,
  verifyPassword,
} from "@/lib/password";
import { normalizeEmail } from "@/lib/identity";
import { limitRequest, requestIp } from "@/lib/rate-limit";
import { RATE_LIMITS } from "@/lib/rate-limit-core";
import { startPrimaryAuth } from "@/lib/session";
import { passwordLoginSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  return safeRoute(async () => {
    const originError = assertSameOrigin(request);
    if (originError) return originError;

    const ipLimited = await limitRequest(
      request,
      "login:password:ip",
      requestIp(request),
      RATE_LIMITS.passwordLoginIp,
    );
    if (ipLimited) return ipLimited;

    const body = await readJson(request, passwordLoginSchema);
    if ("response" in body) return body.response;

    const email = normalizeEmail(body.data.email);
    const emailLimited = await limitRequest(
      request,
      "login:password:email",
      email,
      RATE_LIMITS.passwordLoginEmail,
    );
    if (emailLimited) return emailLimited;

    const user = await prisma.user.findUnique({ where: { email } });

    // Always run a real Argon2 verification so response timing does not
    // reveal whether the email exists.
    const passwordOk = await verifyPassword(
      user?.passwordHash ?? DUMMY_PASSWORD_HASH,
      body.data.password,
    );

    if (!user || !user.passwordHash || !passwordOk) {
      await recordAudit({
        event: "login_failed",
        userId: user?.id ?? null,
        request,
        metadata: { method: "password" },
      });
      return apiError(
        401,
        "invalid_credentials",
        "Email or password is incorrect.",
      );
    }

    if (user.disabledAt) {
      return apiError(
        403,
        "account_unavailable",
        "This account is unavailable.",
      );
    }

    if (!user.emailVerifiedAt) {
      return apiError(
        403,
        "email_unverified",
        "Verify your email before signing in.",
      );
    }

    const result = await startPrimaryAuth(user, request, "password");
    return json({ ok: true, mfa: result.mfa });
  });
}
