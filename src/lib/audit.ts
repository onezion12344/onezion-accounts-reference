import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { clientIpFromHeaders, hashIp, auditSubjectHash } from "./privacy";
import { describeUserAgent } from "./user-agent";

export const AUDIT_EVENTS = [
  "signup_started",
  "signup",
  "login_success",
  "login_failed",
  "otp_failed",
  "mfa_challenge",
  "mfa_failed",
  "logout",
  "password_changed",
  "totp_setup_started",
  "totp_enabled",
  "totp_disabled",
  "passkey_added",
  "passkey_removed",
  "session_revoked",
  "sessions_revoked",
  "account_deleted",
  "admin_user_suspended",
  "admin_user_restored",
  "admin_session_revoked",
] as const;

export type AuditEventType = (typeof AUDIT_EVENTS)[number];

/**
 * Writes a privacy-preserving audit event: keyed IP hash, coarse device label,
 * and a keyed subject hash that survives account deletion. Metadata must never
 * contain emails, raw IPs, tokens or user-entered text.
 */
export async function recordAudit(input: {
  event: AuditEventType;
  userId?: string | null;
  request?: Request;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    const headers = input.request?.headers;
    const ip = headers ? clientIpFromHeaders(headers) : null;

    await prisma.auditEvent.create({
      data: {
        userId: input.userId ?? null,
        subjectHash: input.userId ? auditSubjectHash(input.userId) : null,
        event: input.event,
        ipHash: ip ? hashIp(ip) : null,
        device: headers
          ? describeUserAgent(headers.get("user-agent"))
          : null,
        metadata: input.metadata
          ? (input.metadata as Prisma.InputJsonValue)
          : undefined,
      },
    });
  } catch (error) {
    // Audit failures must not break the auth flow, but they should be visible.
    console.error(
      "[audit] failed to record event:",
      input.event,
      error instanceof Error ? error.message : "unknown error",
    );
  }
}
