import { describe, expect, it } from "vitest";
import {
  decryptSecret,
  encryptSecret,
  hmacHex,
  randomToken,
  sha256Hex,
  signToken,
  timingSafeEqualString,
  verifySignedToken,
} from "@/lib/crypto";

describe("random and hash helpers", () => {
  it("creates unique, URL-safe tokens", () => {
    const a = randomToken(32);
    const b = randomToken(32);
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(a.length).toBeGreaterThan(40);
  });

  it("hashes deterministically and context-separates HMACs", () => {
    expect(sha256Hex("same")).toBe(sha256Hex("same"));
    expect(sha256Hex("same")).not.toBe(sha256Hex("other"));
    expect(hmacHex("a", "value")).toBe(hmacHex("a", "value"));
    expect(hmacHex("a", "value")).not.toBe(hmacHex("b", "value"));
  });

  it("compares strings without throwing on length mismatch", () => {
    expect(timingSafeEqualString("abc", "abc")).toBe(true);
    expect(timingSafeEqualString("abc", "abd")).toBe(false);
    expect(timingSafeEqualString("abc", "abcd")).toBe(false);
  });
});

describe("secret encryption", () => {
  it("round-trips a TOTP secret", () => {
    const encrypted = encryptSecret("JBSWY3DPEHPK3PXP");
    expect(encrypted).toMatch(/^v1\./);
    expect(encrypted).not.toContain("JBSWY3DPEHPK3PXP");
    expect(decryptSecret(encrypted)).toBe("JBSWY3DPEHPK3PXP");
  });

  it("rejects tampered payloads", () => {
    const encrypted = encryptSecret("JBSWY3DPEHPK3PXP");
    const tampered = encrypted.slice(0, -4) + "AAAA";
    expect(() => decryptSecret(tampered)).toThrow();
  });

  it("rejects unsupported versions", () => {
    expect(() => decryptSecret("v2.a.b.c")).toThrow();
  });
});

describe("signed flow tokens", () => {
  it("round-trips a payload with a purpose", () => {
    const token = signToken({ purpose: "mfa", uid: "user_1" }, 60_000);
    const payload = verifySignedToken<{ uid: string }>(token, "mfa");
    expect(payload?.uid).toBe("user_1");
    expect(verifySignedToken(token, "webauthn")).toBeNull();
  });

  it("rejects tampered tokens", () => {
    const token = signToken({ purpose: "mfa", uid: "user_1" }, 60_000);
    expect(verifySignedToken(`${token}x`, "mfa")).toBeNull();
    expect(verifySignedToken(null, "mfa")).toBeNull();
    expect(verifySignedToken("not-a-token", "mfa")).toBeNull();
  });

  it("expires tokens", () => {
    const token = signToken({ purpose: "mfa" }, -1_000);
    expect(verifySignedToken(token, "mfa")).toBeNull();
  });
});
