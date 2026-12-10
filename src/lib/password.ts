import { hash, verify } from "@node-rs/argon2";

/**
 * Argon2id. The Rust binding exposes `Algorithm` as an ambient const enum,
 * which cannot be referenced under `isolatedModules`, so the documented
 * numeric value is used with this note.
 */
const ARGON2ID = 2;

/**
 * OWASP "second recommended" Argon2id settings: 19 MiB, 2 iterations, 1 lane.
 * Tune upward only after measuring the slowest device you support.
 */
export const ARGON2ID_OPTIONS = {
  algorithm: ARGON2ID,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
} as const;

/**
 * A real Argon2id hash of a random throwaway string. Verifying against this
 * when no user exists keeps failed-login timing close to the real path.
 */
export const DUMMY_PASSWORD_HASH =
  "$argon2id$v=19$m=19456,t=2,p=1$lyXwYG1QO0O2PkiPm9r7cw$cfxli4n4veBPDvAIdj76DiZnYtuBNiBFJzEZwqPRDD5E";

export async function hashPassword(password: string): Promise<string> {
  return hash(password, ARGON2ID_OPTIONS);
}

export async function verifyPassword(
  hashString: string | null | undefined,
  password: string,
): Promise<boolean> {
  if (!hashString) return false;
  try {
    return await verify(hashString, password);
  } catch {
    return false;
  }
}
