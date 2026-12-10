import { hmacHex } from "./crypto";
import { normalizeEmail } from "./identity";

export { normalizeEmail };

/** First hop of X-Forwarded-For, then X-Real-IP, then a placeholder. */
export function clientIpFromHeaders(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

export function hashIp(ip: string): string {
  return hmacHex("ip-address", ip);
}

export function bucketKey(scope: string, identifier: string): string {
  return hmacHex(`rate-limit:${scope}`, identifier);
}

export function auditSubjectHash(userId: string): string {
  return hmacHex("audit-subject", userId);
}
