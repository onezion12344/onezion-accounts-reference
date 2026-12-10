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
import { verifyPassword } from "@/lib/password";
import { limitRequest } from "@/lib/rate-limit";
import { RATE_LIMITS } from "@/lib/rate-limit-core";
import { verifySecondFactor } from "@/lib/second-factor";
import {
  clearAuthCookies,
  getAuthContext,
} from "@/lib/session";
import { deleteAccountSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  return safeRoute(async () => {
    const originError = assertSameOrigin(request);
    if (originError) return originError;

    const auth = await getAuthContext();
    if (!auth) {
      return apiError(401, "unauthenticated", "Sign in required.");
    }

    const limited = await limitRequest(
      request,
      "account:delete:user",
      auth.user.id,
      RATE_LIMITS.sensitiveIp,
    );
    if (limited) return limited;

    const body = await readJson(request, deleteAccountSchema);
    if ("response" in body) return body.response;

    if (auth.user.passwordHash) {
      const current = body.data.currentPassword;
      if (
        !current ||
        !(await verifyPassword(auth.user.passwordHash, current))
      ) {
        return apiError(
          400,
          "current_password_incorrect",
          "Your password is incorrect.",
        );
      }
    } else if (auth.user.totpEnabledAt) {
      if (!body.data.code) {
        return apiError(
          400,
          "code_required",
          "Enter a two-factor or recovery code.",
        );
      }
      const result = await verifySecondFactor(auth.user, body.data.code);
      if (!result.ok) {
        return apiError(400, "invalid_code", "That code is invalid.");
      }
    }

    const { id, email } = auth.user;

    // Written first so the event carries the user id; the FK is set to null
    // on delete while subjectHash remains for the anonymised audit trail.
    await recordAudit({
      event: "account_deleted",
      userId: id,
      request,
      metadata: { sessionsRevoked: "all" },
    });

    await prisma.$transaction([
      prisma.devMail.deleteMany({ where: { to: email } }),
      prisma.emailOtp.deleteMany({ where: { email } }),
      prisma.user.delete({ where: { id } }),
    ]);

    await clearAuthCookies();
    return json({ ok: true });
  });
}
