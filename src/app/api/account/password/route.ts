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
  hashPassword,
  verifyPassword,
} from "@/lib/password";
import { limitRequest } from "@/lib/rate-limit";
import { RATE_LIMITS } from "@/lib/rate-limit-core";
import {
  getAuthContext,
  revokeOtherSessions,
} from "@/lib/session";
import { passwordChangeSchema } from "@/lib/validators";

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
      "account:password:user",
      auth.user.id,
      RATE_LIMITS.sensitiveIp,
    );
    if (limited) return limited;

    const body = await readJson(request, passwordChangeSchema);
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
          "Your current password is incorrect.",
        );
      }
    }

    const passwordHash = await hashPassword(body.data.newPassword);
    await prisma.user.update({
      where: { id: auth.user.id },
      data: { passwordHash },
    });

    const revoked = await revokeOtherSessions(
      auth.user.id,
      auth.session.id,
    );

    await recordAudit({
      event: "password_changed",
      userId: auth.user.id,
      request,
      metadata: { otherSessionsRevoked: revoked },
    });

    return json({ ok: true, otherSessionsRevoked: revoked });
  });
}
