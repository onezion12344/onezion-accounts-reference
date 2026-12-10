import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  hkdfSync,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { getEnv } from "./env";

const derivedKeyCache = new Map<string, Buffer>();

function deriveKey(purpose: string): Buffer {
  const cached = derivedKeyCache.get(purpose);
  if (cached) return cached;

  const key = Buffer.from(
    hkdfSync(
      "sha256",
      Buffer.from(getEnv().AUTH_SECRET, "utf8"),
      Buffer.from("onezion-accounts-v1", "utf8"),
      Buffer.from(purpose, "utf8"),
      32,
    ),
  );
  derivedKeyCache.set(purpose, key);
  return key;
}

export function base64url(value: Buffer): string {
  return value.toString("base64url");
}

export function randomToken(bytes = 32): string {
  return base64url(randomBytes(bytes));
}

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/** Keyed hash with a per-context derived key. Never store the raw input. */
export function hmacHex(context: string, value: string): string {
  return createHmac("sha256", deriveKey(`hmac:${context}`))
    .update(value, "utf8")
    .digest("hex");
}

export function timingSafeEqualString(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

const ENCRYPTION_VERSION = "v1";
const ENCRYPTION_AAD = Buffer.from("onezion-accounts:totp-secret:v1", "utf8");

/** AES-256-GCM encryption for small secrets at rest (TOTP shared secrets). */
export function encryptSecret(plaintext: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv(
    "aes-256-gcm",
    deriveKey("totp-secret-encryption"),
    iv,
  );
  cipher.setAAD(ENCRYPTION_AAD);
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return [
    ENCRYPTION_VERSION,
    base64url(iv),
    base64url(tag),
    base64url(ciphertext),
  ].join(".");
}

export function decryptSecret(payload: string): string {
  const [version, ivPart, tagPart, ciphertextPart, ...rest] =
    payload.split(".");
  if (
    version !== ENCRYPTION_VERSION ||
    !ivPart ||
    !tagPart ||
    !ciphertextPart ||
    rest.length > 0
  ) {
    throw new Error("Unsupported encrypted payload.");
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    deriveKey("totp-secret-encryption"),
    Buffer.from(ivPart, "base64url"),
  );
  decipher.setAAD(ENCRYPTION_AAD);
  decipher.setAuthTag(Buffer.from(tagPart, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextPart, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

export type SignedTokenPayload = Record<string, unknown> & {
  exp?: number;
  purpose?: string;
};

/**
 * Compact HMAC-signed token used for short-lived flow state (MFA ticket,
 * WebAuthn challenge, OAuth state). Secrets are random and never stored.
 */
export function signToken(
  payload: Record<string, unknown>,
  ttlMs: number,
): string {
  const body = base64url(
    Buffer.from(
      JSON.stringify({ ...payload, exp: Date.now() + ttlMs }),
      "utf8",
    ),
  );
  const signature = hmacHex("token-signing", body);
  return `${body}.${signature}`;
}

export function verifySignedToken<T extends SignedTokenPayload = SignedTokenPayload>(
  token: string | null | undefined,
  purpose?: string,
): T | null {
  if (!token) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, signature] = parts;
  if (!body || !signature) return null;

  const expected = hmacHex("token-signing", body);
  if (!timingSafeEqualString(signature, expected)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(body, "base64url").toString("utf8"),
    ) as T;
    if (typeof payload.exp !== "number" || payload.exp <= Date.now()) {
      return null;
    }
    if (purpose && payload.purpose !== purpose) return null;
    return payload;
  } catch {
    return null;
  }
}
