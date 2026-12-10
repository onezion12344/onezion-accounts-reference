import { randomBytes } from "node:crypto";
import { authenticator } from "otplib";
import { hmacHex } from "./crypto";

authenticator.options = { window: 1 };

export const TOTP_ISSUER = "OneZion Accounts";
export const RECOVERY_CODE_COUNT = 10;

export function generateTotpSecret(): string {
  return authenticator.generateSecret();
}

export function totpKeyUri(email: string, secret: string): string {
  return authenticator.keyuri(email, TOTP_ISSUER, secret);
}

export function verifyTotpCode(secret: string, code: string): boolean {
  const token = code.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(token)) return false;
  try {
    return authenticator.check(token, secret);
  } catch {
    return false;
  }
}

/** Human-friendly one-time recovery codes, shown exactly once. */
export function generateRecoveryCodes(
  count = RECOVERY_CODE_COUNT,
): string[] {
  return Array.from({ length: count }, () =>
    randomBytes(8)
      .toString("hex")
      .replace(/(.{4})(?=.)/g, "$1-"),
  );
}

export function normalizeRecoveryCode(code: string): string {
  return code.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function hashRecoveryCode(code: string): string {
  return hmacHex("recovery-code", normalizeRecoveryCode(code));
}
