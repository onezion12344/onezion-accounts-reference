import { NextRequest } from "next/server";
import {
  apiError,
  assertSameOrigin,
  json,
  readJson,
  safeRoute,
} from "@/lib/api";
import { recordAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { sendOtpEmail } from "@/lib/email";
import { hashPassword } from "@/lib/password";
import { normalizeEmail } from "@/lib/identity";
import { generateOtpCode, hashOtpCode, OTP_TTL_MS } from "@/lib/otp";
import { limitRequest, requestIp } from "@/lib/rate-limit";
import { RATE_LIMITS } from "@/lib/rate-limit-core";
import { signupSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  return safeRoute(async () => {
    const originError = assertSameOrigin(request);
    if (originError) return originError;

    const limited = await limitRequest(
      request,
      "signup:ip",
      requestIp(request),
      RATE_LIMITS.signup,
    );
    if (limited) return limited;

    const body = await readJson(request, signupSchema);
    if ("response" in body) return body.response;

    const email = normalizeEmail(body.data.email);
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true, emailVerifiedAt: true, disabledAt: true },
    });

    if (existing?.disabledAt) {
      return apiError(
        403,
        "account_unavailable",
        "This account is unavailable.",
      );
    }
    if (existing?.emailVerifiedAt) {
      return apiError(
        409,
        "email_taken",
        "An account with this email already exists. Sign in instead.",
      );
    }

    // The account is only created after the code is verified, so an
    // unverified signup can never be pre-hijacked.
    const passwordHash = await hashPassword(body.data.password);
    const code = generateOtpCode();
    const now = new Date();

    await prisma.emailOtp.create({
      data: {
        email,
        codeHash: hashOtpCode(email, code),
        purpose: "signup",
        pendingPasswordHash: passwordHash,
        pendingDisplayName: body.data.displayName ?? null,
        expiresAt: new Date(now.getTime() + OTP_TTL_MS),
      },
    });

    try {
      await sendOtpEmail(email, code);
    } catch {
      return apiError(
        502,
        "email_failed",
        "We could not send the email. Try again shortly.",
      );
    }

    await recordAudit({
      event: "signup_started",
      userId: existing?.id ?? null,
      request,
      metadata: { stage: "otp_sent" },
    });

    return json({ ok: true });
  });
}
