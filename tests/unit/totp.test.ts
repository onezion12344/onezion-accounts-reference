import { authenticator } from "otplib";
import { describe, expect, it } from "vitest";
import {
  generateRecoveryCodes,
  generateTotpSecret,
  hashRecoveryCode,
  normalizeRecoveryCode,
  totpKeyUri,
  verifyTotpCode,
} from "@/lib/totp";

describe("TOTP", () => {
  it("generates a base32 secret and a usable otpauth URI", () => {
    const secret = generateTotpSecret();
    expect(secret).toMatch(/^[A-Z2-7]+$/);
    const uri = totpKeyUri("sam@example.com", secret);
    expect(uri).toContain("otpauth://totp/");
    expect(uri).toContain("OneZion%20Accounts");
    expect(uri).toContain("sam%40example.com");
  });

  it("accepts the current code and rejects a wrong one", () => {
    const secret = generateTotpSecret();
    const code = authenticator.generate(secret);
    expect(verifyTotpCode(secret, code)).toBe(true);
    expect(verifyTotpCode(secret, code === "000000" ? "111111" : "000000")).toBe(
      false,
    );
    expect(verifyTotpCode(secret, "not-a-code")).toBe(false);
  });

  it("generates ten grouped recovery codes", () => {
    const codes = generateRecoveryCodes();
    expect(codes).toHaveLength(10);
    for (const code of codes) {
      expect(code).toMatch(/^[0-9a-f]{4}(-[0-9a-f]{4}){3}$/);
    }
    expect(new Set(codes).size).toBe(10);
  });

  it("normalises recovery codes before hashing", () => {
    const code = "A1B2-C3D4-E5F6-7890";
    expect(normalizeRecoveryCode(code)).toBe("a1b2c3d4e5f67890");
    expect(hashRecoveryCode(code)).toBe(
      hashRecoveryCode("a1b2 c3d4 e5f6 7890"),
    );
    expect(hashRecoveryCode(code)).not.toBe(
      hashRecoveryCode("0000-0000-0000-0000"),
    );
  });
});
