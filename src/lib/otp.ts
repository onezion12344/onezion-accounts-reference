import { randomInt } from "node:crypto";
import { hmacHex } from "./crypto";
import { normalizeEmail } from "./identity";

export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
export const OTP_LENGTH = 6;

export function generateOtpCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(OTP_LENGTH, "0");
}

export function isValidOtpFormat(code: string): boolean {
  return new RegExp(`^\\d{${OTP_LENGTH}}$`).test(code.trim());
}

export function hashOtpCode(email: string, code: string): string {
  return hmacHex(
    "email-otp",
    `${normalizeEmail(email)}:${code.trim()}`,
  );
}
