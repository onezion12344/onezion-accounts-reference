import { describe, expect, it } from "vitest";
import {
  generateOtpCode,
  hashOtpCode,
  isValidOtpFormat,
} from "@/lib/otp";

describe("email OTP helpers", () => {
  it("generates six-digit codes", () => {
    for (let index = 0; index < 200; index += 1) {
      expect(generateOtpCode()).toMatch(/^\d{6}$/);
    }
  });

  it("validates code format", () => {
    expect(isValidOtpFormat("123456")).toBe(true);
    expect(isValidOtpFormat(" 123456 ")).toBe(true);
    expect(isValidOtpFormat("12345")).toBe(false);
    expect(isValidOtpFormat("abcdef")).toBe(false);
  });

  it("normalises email casing and whitespace when hashing", () => {
    expect(hashOtpCode("User@Example.com", "123456")).toBe(
      hashOtpCode("  user@example.com ", "123456"),
    );
    expect(hashOtpCode("user@example.com", "123456")).not.toBe(
      hashOtpCode("user@example.com", "654321"),
    );
  });
});
