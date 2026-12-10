import { NextRequest } from "next/server";
import type { User } from "@prisma/client";
import {
  apiError,
  assertSameOrigin,
  json,
  readJson,
  safeRoute,
} from "@/lib/api";
import { recordAudit } from "@/lib/audit";
import { timingSafeEqualString } from "@/lib/crypto";
import { prisma } from "@/lib/db";
import { isAdminEmail } from "@/lib/env";
import { normalizeEmail } from "@/lib/identity";
import {
  hashOtpCode,
  OTP_MAX_ATTEMPTS,
} from "@/lib/otp";
import { limitRequest, requestIp } from "@/lib/rate-limit";
import { RATE_LIMITS } from "@/lib/rate-limit-core";
import { startPrimaryAuth } from "@/lib/session";
import { otpVerifySchema } from "@/lib/validators";

class DisabledAccountError extends Error {}

export async function POST(request: NextRequest) {
  return safeRoute(async () => {
    const originError = assertSameOrigin(request);
    if (originError) return originError;

    const ipLimited = await limitRequest(
      request,
      "otp:verify:ip",
      requestIp(request),
      RATE_LIMITS.otpVerifyIp,
    );
    if (ipLimited) return ipLimited;

    const body = await readJson(request, otpVerifySchema);
    if ("response" in body) return body.response;

    const email = normalizeEmail(body.data.email);
    const emailLimited = await limitRequest(
      request,
      "otp:verify:email",
      email,
      RATE_LIMITS.otpVerifyEmail,
    );
    if (emailLimited) return emailLimited;

    const otp = await prisma.emailOtp.findFirst({
      where: {
        email,
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!otp) {
      return apiError(
        400,
        "invalid_code",
        "That code is invalid or has expired.",
      );
    }
    if (otp.attempts >= OTP_MAX_ATTEMPTS) {
      return apiError(
        429,
        "code_locked",
        "Too many attempts for this code. Request a new one.",
      );
    }

    const providedHash = hashOtpCode(email, body.data.code);
    if (!timingSafeEqualString(providedHash, otp.codeHash)) {
      await prisma.emailOtp.update({
        where: { id: otp.id },
        data: { attempts: { increment: 1 } },
      });
      const candidate = await prisma.user.findUnique({
        where: { email },
        select: { id: true },
      });
      await recordAudit({
        event: "otp_failed",
        userId: candidate?.id ?? null,
        request,
      });
      return apiError(
        400,
        "invalid_code",
        "That code is invalid or has expired.",
      );
    }

    let outcome: {
      user: User;
      created: boolean;
    };

    try {
      outcome = await prisma.$transaction(async (tx) => {
        await tx.emailOtp.update({
          where: { id: otp.id },
          data: { consumedAt: new Date() },
        });
        await tx.emailOtp.deleteMany({
          where: { email, id: { not: otp.id } },
        });

        const existing = await tx.user.findUnique({ where: { email } });
        if (existing) {
          if (existing.disabledAt) throw new DisabledAccountError();
          const user = existing.emailVerifiedAt
            ? existing
            : await tx.user.update({
                where: { id: existing.id },
                data: { emailVerifiedAt: new Date() },
              });
          return { user, created: false };
        }

        const user = await tx.user.create({
          data: {
            email,
            emailVerifiedAt: new Date(),
            passwordHash: otp.pendingPasswordHash,
            displayName: otp.pendingDisplayName,
            role: isAdminEmail(email) ? "ADMIN" : "USER",
          },
        });
        return { user, created: true };
      });
    } catch (error) {
      if (error instanceof DisabledAccountError) {
        return apiError(
          403,
          "account_unavailable",
          "This account is unavailable.",
        );
      }
      throw error;
    }

    if (outcome.created) {
      await recordAudit({
        event: "signup",
        userId: outcome.user.id,
        request,
        metadata: { method: "otp", stage: "completed" },
      });
    }

    const result = await startPrimaryAuth(outcome.user, request, "otp");
    return json({ ok: true, mfa: result.mfa });
  });
}
