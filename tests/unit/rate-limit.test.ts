import { describe, expect, it } from "vitest";
import {
  consumeRateLimit,
  type RateLimitStore,
} from "@/lib/rate-limit-core";

class MemoryStore implements RateLimitStore {
  private buckets = new Map<string, number>();

  async increment(key: string, windowStart: Date): Promise<number> {
    const bucket = `${key}:${windowStart.toISOString()}`;
    const next = (this.buckets.get(bucket) ?? 0) + 1;
    this.buckets.set(bucket, next);
    return next;
  }
}

const policy = { limit: 3, windowMs: 60_000 };

describe("fixed-window rate limiting", () => {
  it("allows requests up to the limit and blocks the next one", async () => {
    const store = new MemoryStore();
    const now = new Date("2026-01-01T00:00:10Z");

    await expect(
      consumeRateLimit(store, { key: "k", policy, now }),
    ).resolves.toMatchObject({ allowed: true, remaining: 2 });
    await expect(
      consumeRateLimit(store, { key: "k", policy, now }),
    ).resolves.toMatchObject({ allowed: true, remaining: 1 });
    await expect(
      consumeRateLimit(store, { key: "k", policy, now }),
    ).resolves.toMatchObject({ allowed: true, remaining: 0 });

    const blocked = await consumeRateLimit(store, { key: "k", policy, now });
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(50);
  });

  it("resets in the next window", async () => {
    const store = new MemoryStore();
    const now = new Date("2026-01-01T00:00:10Z");
    for (let index = 0; index < 4; index += 1) {
      await consumeRateLimit(store, { key: "k", policy, now });
    }

    const later = new Date("2026-01-01T00:01:11Z");
    await expect(
      consumeRateLimit(store, { key: "k", policy, now: later }),
    ).resolves.toMatchObject({ allowed: true, remaining: 2 });
  });

  it("keeps separate identities independent", async () => {
    const store = new MemoryStore();
    const now = new Date("2026-01-01T00:00:10Z");
    for (let index = 0; index < 4; index += 1) {
      await consumeRateLimit(store, { key: "ip-a", policy, now });
    }
    await expect(
      consumeRateLimit(store, { key: "ip-b", policy, now }),
    ).resolves.toMatchObject({ allowed: true });
  });
});
