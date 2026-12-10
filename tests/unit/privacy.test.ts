import { describe, expect, it } from "vitest";
import {
  auditSubjectHash,
  bucketKey,
  hashIp,
  normalizeEmail,
} from "@/lib/privacy";

describe("privacy helpers", () => {
  it("normalises email", () => {
    expect(normalizeEmail("  Sam@Example.COM ")).toBe("sam@example.com");
  });

  it("produces stable, context-separated keyed hashes", () => {
    expect(hashIp("203.0.113.4")).toBe(hashIp("203.0.113.4"));
    expect(hashIp("203.0.113.4")).not.toContain("203.0.113.4");
    expect(bucketKey("otp", "sam@example.com")).not.toBe(
      bucketKey("login", "sam@example.com"),
    );
    expect(auditSubjectHash("user_1")).toBe(auditSubjectHash("user_1"));
    expect(auditSubjectHash("user_1")).not.toBe(auditSubjectHash("user_2"));
  });
});
