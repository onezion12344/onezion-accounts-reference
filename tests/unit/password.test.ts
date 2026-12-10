import { describe, expect, it } from "vitest";
import {
  DUMMY_PASSWORD_HASH,
  hashPassword,
  verifyPassword,
} from "@/lib/password";

describe("password hashing", () => {
  it("produces an Argon2id hash with the documented cost", async () => {
    const hash = await hashPassword("correct horse battery staple");
    expect(hash).toMatch(/^\$[a-z0-9]+\$v=19\$m=19456,t=2,p=1\$/);
  });

  it("verifies the right password and rejects the wrong one", async () => {
    const hash = await hashPassword("a very long passphrase");
    await expect(verifyPassword(hash, "a very long passphrase")).resolves.toBe(
      true,
    );
    await expect(verifyPassword(hash, "a very long passphras")).resolves.toBe(
      false,
    );
  });

  it("fails closed for missing or malformed hashes", async () => {
    await expect(verifyPassword(null, "anything")).resolves.toBe(false);
    await expect(verifyPassword("not-a-hash", "anything")).resolves.toBe(false);
  });

  it("keeps a valid dummy hash for timing equalisation", async () => {
    expect(DUMMY_PASSWORD_HASH).toMatch(/^\$[a-z0-9]+\$v=19\$/);
    await expect(
      verifyPassword(DUMMY_PASSWORD_HASH, "definitely not the dummy input"),
    ).resolves.toBe(false);
  });
});
