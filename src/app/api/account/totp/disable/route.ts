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
import { limitRequest } from "@/lib/rate-limit";
import { RATE_LIMITS } from "@/lib/rate-limit-core";
import { verifySecondFactor } from "@/lib/second-factor";
import { getAuthContext } from "@/lib/session";
import { mfaVerifySchema } from "@/lib/validators";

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
      "account:totp:disable:user",
      auth.user.id,
      RATE_LIMITS.sensitiveIp,
    );
    if (limited) return limited;

    if (!auth.user.totpEnabledAt) {
      return apiError(
        409,
        "totp_not_enabled",
        "Two-factor authentication is not enabled.",
      );
    }

    const body = await readJson(request, mfaVerifySchema);
    if ("response" in body) return body.response;

    const result = await verifySecondFactor(auth.user, body.data.code);
    if (!result.ok) {
      return apiError(400, "invalid_code", "That code is invalid.");
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: auth.user.id },
        data: { totpSecretEnc: null, totpEnabledAt: null },
      }),
      prisma.recoveryCode.deleteMany({ where: { userId: auth.user.id } }),
    ]);

    await recordAudit({
      event: "totp_disabled",
      userId: auth.user.id,
      request,
      metadata: { usedRecoveryCode: result.usedRecoveryCode },
    });

    return json({ ok: true });
  });
}
