import { describe, expect, it } from "vitest";
import {
  deleteAccountSchema,
  displayNameSchema,
  emailSchema,
  passwordSchema,
  signupSchema,
} from "@/lib/validators";

describe("input validation", () => {
  it("normalises email addresses", () => {
    expect(emailSchema.parse("  Sam@Example.COM ")).toBe("sam@example.com");
    expect(emailSchema.safeParse("not-an-email").success).toBe(false);
    expect(emailSchema.safeParse(`${"a".repeat(250)}@example.com`).success).toBe(
      false,
    );
  });

  it("enforces the password length policy", () => {
    expect(passwordSchema.safeParse("short").success).toBe(false);
    expect(passwordSchema.safeParse("a".repeat(10)).success).toBe(true);
    expect(passwordSchema.safeParse("a".repeat(129)).success).toBe(false);
  });

  it("treats an empty display name as absent", () => {
    expect(displayNameSchema.parse("")).toBeUndefined();
    expect(displayNameSchema.parse("  Sam  ")).toBe("Sam");
    expect(displayNameSchema.safeParse("x".repeat(61)).success).toBe(false);
  });

  it("requires an explicit DELETE confirmation", () => {
    expect(deleteAccountSchema.safeParse({ confirm: "delete" }).success).toBe(
      false,
    );
    expect(deleteAccountSchema.safeParse({ confirm: "DELETE" }).success).toBe(
      true,
    );
  });

  it("accepts a complete signup body", () => {
    const parsed = signupSchema.parse({
      email: "Sam@Example.com",
      password: "a-long-enough-password",
      displayName: "Sam",
    });
    expect(parsed.email).toBe("sam@example.com");
    expect(parsed.displayName).toBe("Sam");
  });
});
