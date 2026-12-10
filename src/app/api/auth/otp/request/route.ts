import { NextRequest } from "next/server";
import {
  assertSameOrigin,
  apiError,
  json,
  readJson,
  safeRoute,
} from "@/lib/api";
import { prisma } from "@/lib/db";
import { sendOtpEmail } from "@/lib/email";
import { normalizeEmail } from "@/lib/identity";
import {
  generateOtpCode,
  hashOtpCode,
  OTP_RESEND_COOLDOWN_MS,
  OTP_TTL_MS,
} from "@/lib/otp";
import { limitRequest, requestIp } from "@/lib/rate-limit";
import { RATE_LIMITS } from "@/lib/rate-limit-core";
import { otpRequestSchema } from "@/lib/validators";

/**
 * Passwordless sign-in / sign-up code. The response is always generic so the
 * endpoint cannot be used to enumerate accounts.
 */
export async function POST(request: NextRequest) {
  return safeRoute(async () => {
    const originError = assertSameOrigin(request);
    if (originError) return originError;

    const ipLimited = await limitRequest(
      request,
      "otp:request:ip",
      requestIp(request),
      RATE_LIMITS.otpRequestIp,
    );
    if (ipLimited) return ipLimited;

    const body = await readJson(request, otpRequestSchema);
    if ("response" in body) return body.response;

    const email = normalizeEmail(body.data.email);
    const emailLimited = await limitRequest(
      request,
      "otp:request:email",
      email,
      RATE_LIMITS.otpRequestEmail,
    );
    if (emailLimited) return emailLimited;

    const user = await prisma.user.findUnique({
      where: { email },
      select: { disabledAt: true },
    });
    if (user?.disabledAt) {
      return json({ ok: true });
    }

    const recent = await prisma.emailOtp.findFirst({
      where: {
        email,
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    });
    if (
      recent &&
      Date.now() - recent.createdAt.getTime() < OTP_RESEND_COOLDOWN_MS
    ) {
      return json({ ok: true });
    }

    const code = generateOtpCode();
    await prisma.emailOtp.create({
      data: {
        email,
        codeHash: hashOtpCode(email, code),
        purpose: "login",
        expiresAt: new Date(Date.now() + OTP_TTL_MS),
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

    return json({ ok: true });
  });
}
