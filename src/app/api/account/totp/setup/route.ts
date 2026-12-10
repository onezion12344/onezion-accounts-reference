import { NextRequest } from "next/server";
import QRCode from "qrcode";
import { apiError, assertSameOrigin, json, safeRoute } from "@/lib/api";
import { recordAudit } from "@/lib/audit";
import { encryptSecret } from "@/lib/crypto";
import { prisma } from "@/lib/db";
import { limitRequest } from "@/lib/rate-limit";
import { RATE_LIMITS } from "@/lib/rate-limit-core";
import { getAuthContext } from "@/lib/session";
import { generateTotpSecret, totpKeyUri } from "@/lib/totp";

export async function POST(request: NextRequest) {
  return safeRoute(async () => {
    const originError = assertSameOrigin(request);
    if (originError) return originError;

    const auth = await getAuthContext();
    if (!auth) {
      return apiError(401, "unauthenticated", "Sign in required.");
    }

    const limited = await limitRequest(
      request,
      "account:totp:setup:user",
      auth.user.id,
      RATE_LIMITS.sensitiveIp,
    );
    if (limited) return limited;

    if (auth.user.totpEnabledAt) {
      return apiError(
        409,
        "totp_already_enabled",
        "Two-factor authentication is already enabled.",
      );
    }

    const secret = generateTotpSecret();
    const uri = totpKeyUri(auth.user.email, secret);
    const qrDataUrl = await QRCode.toDataURL(uri, {
      margin: 1,
      width: 240,
      color: { dark: "#0b1511", light: "#ffffff" },
    });

    await prisma.user.update({
      where: { id: auth.user.id },
      data: { totpSecretEnc: encryptSecret(secret) },
    });

    await recordAudit({
      event: "totp_setup_started",
      userId: auth.user.id,
      request,
    });

    return json({ secret, uri, qrDataUrl });
  });
}
