import "server-only";
import type { NextResponse } from "next/server";
import { apiError } from "./api";
import { prisma } from "./db";
import { getEnv } from "./env";
import { bucketKey, clientIpFromHeaders } from "./privacy";
import {
  consumeRateLimit,
  type RateLimitPolicy,
  type RateLimitStore,
} from "./rate-limit-core";

export const prismaRateLimitStore: RateLimitStore = {
  async increment(key, windowStart) {
    const bucket = await prisma.rateLimitBucket.upsert({
      where: { key_windowStart: { key, windowStart } },
      create: { key, windowStart, count: 1 },
      update: { count: { increment: 1 } },
    });

    // Opportunistic cleanup keeps the table small without a scheduler.
    if (Math.random() < 0.01) {
      void prisma.rateLimitBucket
        .deleteMany({
          where: {
            windowStart: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
          },
        })
        .catch(() => undefined);
    }

    return bucket.count;
  },
};

/**
 * Applies a named policy to an identifier (already a stable, non-secret
 * string such as an IP or email). Returns a 429 response when exceeded.
 */
export async function limitRequest(
  request: Request,
  scope: string,
  identifier: string,
  policy: RateLimitPolicy,
): Promise<NextResponse | null> {
  const factor = getEnv().RATE_LIMIT_FACTOR;
  const result = await consumeRateLimit(prismaRateLimitStore, {
    key: bucketKey(scope, identifier),
    policy: {
      limit: Math.max(1, Math.ceil(policy.limit * factor)),
      windowMs: policy.windowMs,
    },
  });

  if (result.allowed) return null;

  return apiError(
    429,
    "rate_limited",
    "Too many attempts. Wait a moment and try again.",
    { "Retry-After": String(result.retryAfterSeconds) },
  );
}

export function requestIp(request: Request): string {
  return clientIpFromHeaders(request.headers);
}
