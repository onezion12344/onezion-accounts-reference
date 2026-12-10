import "server-only";
import type { User } from "@prisma/client";
import { decryptSecret } from "./crypto";
import { prisma } from "./db";
import {
  hashRecoveryCode,
  normalizeRecoveryCode,
  verifyTotpCode,
} from "./totp";

export type SecondFactorResult = {
  ok: boolean;
  usedRecoveryCode: boolean;
};

/**
 * Accepts either a current TOTP code or an unused recovery code. Recovery
 * codes are consumed atomically so two requests cannot reuse one.
 */
export async function verifySecondFactor(
  user: User,
  code: string,
): Promise<SecondFactorResult> {
  const trimmed = code.trim();

  if (/^\d{6}$/.test(trimmed)) {
    if (!user.totpSecretEnc) {
      return { ok: false, usedRecoveryCode: false };
    }
    try {
      return {
        ok: verifyTotpCode(decryptSecret(user.totpSecretEnc), trimmed),
        usedRecoveryCode: false,
      };
    } catch {
      return { ok: false, usedRecoveryCode: false };
    }
  }

  if (normalizeRecoveryCode(trimmed).length < 8) {
    return { ok: false, usedRecoveryCode: false };
  }

  const record = await prisma.recoveryCode.findFirst({
    where: {
      userId: user.id,
      codeHash: hashRecoveryCode(trimmed),
      usedAt: null,
    },
    select: { id: true },
  });
  if (!record) {
    return { ok: false, usedRecoveryCode: false };
  }

  const consumed = await prisma.recoveryCode.updateMany({
    where: { id: record.id, usedAt: null },
    data: { usedAt: new Date() },
  });

  return { ok: consumed.count === 1, usedRecoveryCode: consumed.count === 1 };
}
