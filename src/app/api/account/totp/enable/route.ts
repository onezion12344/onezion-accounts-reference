import { NextRequest } from "next/server";
import {
  apiError,
  assertSameOrigin,
  json,
  readJson,
  safeRoute,
} from "@/lib/api";
import { recordAudit } from "@/lib/audit";
import { decryptSecret } from "@/lib/crypto";
import { prisma } from "@/lib/db";
import { limitRequest } from "@/lib/rate-limit";
import { RATE_LIMITS } from "@/lib/rate-limit-core";
import { getAuthContext } from "@/lib/session";
import {
  generateRecoveryCodes,
  hashRecoveryCode,
  verifyTotpCode,
} from "@/lib/totp";
import { totpCodeSchema } from "@/lib/validators";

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
      "account:totp:enable:user",
      auth.user.id,
      RATE_LIMITS.sensitiveIp,
    );
    if (limited) return limited;

    const body = await readJson(request, totpCodeSchema);
    if ("response" in body) return body.response;

    if (auth.user.totpEnabledAt) {
      return apiError(
        409,
        "totp_already_enabled",
        "Two-factor authentication is already enabled.",
      );
    }
    if (!auth.user.totpSecretEnc) {
      return apiError(
        400,
        "totp_not_started",
        "Start two-factor setup first.",
      );
    }

    let valid = false;
    try {
      valid = verifyTotpCode(
        decryptSecret(auth.user.totpSecretEnc),
        body.data.code,
      );
    } catch {
      valid = false;
    }
    if (!valid) {
      return apiError(
        400,
        "invalid_code",
        "That code is not valid. Check your authenticator and try again.",
      );
    }

    const recoveryCodes = generateRecoveryCodes();

    await prisma.$transaction([
      prisma.user.update({
        where: { id: auth.user.id },
        data: { totpEnabledAt: new Date() },
      }),
      prisma.recoveryCode.deleteMany({ where: { userId: auth.user.id } }),
      prisma.recoveryCode.createMany({
        data: recoveryCodes.map((code) => ({
          userId: auth.user.id,
          codeHash: hashRecoveryCode(code),
        })),
      }),
    ]);

    await recordAudit({
      event: "totp_enabled",
      userId: auth.user.id,
      request,
    });

    // These are shown once and never again.
    return json({ ok: true, recoveryCodes });
  });
}
