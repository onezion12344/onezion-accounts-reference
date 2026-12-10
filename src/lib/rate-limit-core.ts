export type RateLimitPolicy = {
  limit: number;
  windowMs: number;
};

export type RateLimitStore = {
  /** Atomically increments the counter for a key/window and returns the new value. */
  increment(key: string, windowStart: Date): Promise<number>;
};

export type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
};

/**
 * Fixed-window limiter. Small, deterministic, and store-agnostic so the core
 * is unit tested without a database. The Prisma store makes it work across
 * multiple app instances.
 */
export async function consumeRateLimit(
  store: RateLimitStore,
  options: {
    key: string;
    policy: RateLimitPolicy;
    now?: Date;
  },
): Promise<RateLimitResult> {
  const now = options.now ?? new Date();
  const { limit, windowMs } = options.policy;
  const windowStartMs = Math.floor(now.getTime() / windowMs) * windowMs;
  const windowStart = new Date(windowStartMs);

  const count = await store.increment(options.key, windowStart);
  const allowed = count <= limit;
  const retryAfterSeconds = allowed
    ? 0
    : Math.max(1, Math.ceil((windowStartMs + windowMs - now.getTime()) / 1000));

  return {
    allowed,
    limit,
    remaining: Math.max(0, limit - count),
    retryAfterSeconds,
  };
}

/** Default policies. Limits are multiplied by RATE_LIMIT_FACTOR at runtime. */
export const RATE_LIMITS = {
  signup: { limit: 5, windowMs: 15 * 60_000 },
  otpRequestIp: { limit: 20, windowMs: 15 * 60_000 },
  otpRequestEmail: { limit: 5, windowMs: 15 * 60_000 },
  otpVerifyIp: { limit: 30, windowMs: 15 * 60_000 },
  otpVerifyEmail: { limit: 10, windowMs: 15 * 60_000 },
  passwordLoginIp: { limit: 20, windowMs: 15 * 60_000 },
  passwordLoginEmail: { limit: 10, windowMs: 15 * 60_000 },
  mfaIp: { limit: 30, windowMs: 15 * 60_000 },
  passkeyIp: { limit: 30, windowMs: 15 * 60_000 },
  sensitiveIp: { limit: 30, windowMs: 15 * 60_000 },
  adminIp: { limit: 60, windowMs: 15 * 60_000 },
} satisfies Record<string, RateLimitPolicy>;
