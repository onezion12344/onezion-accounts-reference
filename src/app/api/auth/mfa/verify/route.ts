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
import { limitRequest, requestIp } from "@/lib/rate-limit";
import { RATE_LIMITS } from "@/lib/rate-limit-core";
import { verifySecondFactor } from "@/lib/second-factor";
import {
  clearMfaTicket,
  completeMfa,
  readMfaTicket,
} from "@/lib/session";
import { mfaVerifySchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  return safeRoute(async () => {
    const originError = assertSameOrigin(request);
    if (originError) return originError;

    const ticket = await readMfaTicket();
    if (!ticket) {
      return apiError(
        401,
        "mfa_expired",
        "Your sign-in attempt expired. Start again.",
      );
    }

    const ipLimited = await limitRequest(
      request,
      "mfa:verify:ip",
      requestIp(request),
      RATE_LIMITS.mfaIp,
    );
    if (ipLimited) return ipLimited;

    const userLimited = await limitRequest(
      request,
      "mfa:verify:user",
      ticket.userId,
      RATE_LIMITS.mfaIp,
    );
    if (userLimited) return userLimited;

    const body = await readJson(request, mfaVerifySchema);
    if ("response" in body) return body.response;

    const user = await prisma.user.findUnique({
      where: { id: ticket.userId },
    });
    if (!user || !user.totpEnabledAt || user.disabledAt) {
      await clearMfaTicket();
      return apiError(
        401,
        "mfa_expired",
        "Your sign-in attempt expired. Start again.",
      );
    }

    const result = await verifySecondFactor(user, body.data.code);
    if (!result.ok) {
      await recordAudit({
        event: "mfa_failed",
        userId: user.id,
        request,
      });
      return apiError(400, "invalid_code", "That code is invalid.");
    }

    await completeMfa(user.id, ticket.method, request);
    return json({ ok: true, usedRecoveryCode: result.usedRecoveryCode });
  });
}
