import { NextRequest } from "next/server";
import type {
  AuthenticatorTransportFuture,
  AuthenticationResponseJSON,
} from "@simplewebauthn/server";
import { verifyAuthenticationResponse } from "@simplewebauthn/server";
import {
  apiError,
  assertSameOrigin,
  json,
  readJson,
  safeRoute,
} from "@/lib/api";
import { recordAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { rpID, rpOrigin } from "@/lib/env";
import { limitRequest, requestIp } from "@/lib/rate-limit";
import { RATE_LIMITS } from "@/lib/rate-limit-core";
import { startPrimaryAuth } from "@/lib/session";
import { passkeyAuthVerifySchema } from "@/lib/validators";
import { takeWebAuthnChallenge } from "@/lib/webauthn";

export async function POST(request: NextRequest) {
  return safeRoute(async () => {
    const originError = assertSameOrigin(request);
    if (originError) return originError;

    const limited = await limitRequest(
      request,
      "passkey:auth:verify:ip",
      requestIp(request),
      RATE_LIMITS.passkeyIp,
    );
    if (limited) return limited;

    const body = await readJson(request, passkeyAuthVerifySchema);
    if ("response" in body) return body.response;

    const response = body.data
      .response as unknown as AuthenticationResponseJSON;

    const challenge = await takeWebAuthnChallenge("authenticate");
    if (!challenge) {
      return apiError(
        400,
        "challenge_expired",
        "This passkey request expired. Try again.",
      );
    }

    const passkey = await prisma.passkey.findUnique({
      where: { credentialId: response.id },
      include: { user: true },
    });
    if (!passkey || passkey.user.disabledAt) {
      await recordAudit({
        event: "login_failed",
        userId: passkey?.userId ?? null,
        request,
        metadata: { method: "passkey" },
      });
      return apiError(401, "passkey_failed", "That passkey was not accepted.");
    }

    let verification;
    try {
      verification = await verifyAuthenticationResponse({
        response,
        expectedChallenge: challenge.challenge,
        expectedOrigin: rpOrigin(),
        expectedRPID: rpID(),
        credential: {
          id: passkey.credentialId,
          publicKey: new Uint8Array(passkey.publicKey),
          counter: Number(passkey.counter),
          transports: passkey.transports as AuthenticatorTransportFuture[],
        },
        requireUserVerification: true,
      });
    } catch {
      verification = null;
    }

    if (!verification?.verified) {
      await recordAudit({
        event: "login_failed",
        userId: passkey.userId,
        request,
        metadata: { method: "passkey" },
      });
      return apiError(401, "passkey_failed", "That passkey was not accepted.");
    }

    await prisma.passkey.update({
      where: { id: passkey.id },
      data: {
        counter: BigInt(verification.authenticationInfo.newCounter),
        lastUsedAt: new Date(),
      },
    });

    const result = await startPrimaryAuth(passkey.user, request, "passkey");
    return json({ ok: true, mfa: result.mfa });
  });
}
