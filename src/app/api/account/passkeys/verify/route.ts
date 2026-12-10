import { NextRequest } from "next/server";
import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { verifyRegistrationResponse } from "@simplewebauthn/server";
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
import { getAuthContext } from "@/lib/session";
import { describeUserAgent } from "@/lib/user-agent";
import { passkeyRegisterVerifySchema } from "@/lib/validators";
import { takeWebAuthnChallenge } from "@/lib/webauthn";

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
      "passkey:register:verify:ip",
      requestIp(request),
      RATE_LIMITS.passkeyIp,
    );
    if (limited) return limited;

    const body = await readJson(request, passkeyRegisterVerifySchema);
    if ("response" in body) return body.response;

    const challenge = await takeWebAuthnChallenge("register");
    if (!challenge || challenge.userId !== auth.user.id) {
      return apiError(
        400,
        "challenge_expired",
        "This passkey request expired. Try again.",
      );
    }

    let verification;
    try {
      verification = await verifyRegistrationResponse({
        response: body.data.response as unknown as RegistrationResponseJSON,
        expectedChallenge: challenge.challenge,
        expectedOrigin: rpOrigin(),
        expectedRPID: rpID(),
        requireUserVerification: true,
      });
    } catch {
      return apiError(
        400,
        "passkey_failed",
        "We could not verify that passkey.",
      );
    }

    if (!verification.verified) {
      return apiError(
        400,
        "passkey_failed",
        "We could not verify that passkey.",
      );
    }

    const { credential } = verification.registrationInfo;
    const label =
      body.data.label ||
      describeUserAgent(request.headers.get("user-agent"));

    await prisma.passkey.create({
      data: {
        userId: auth.user.id,
        credentialId: credential.id,
        publicKey: Buffer.from(credential.publicKey),
        counter: BigInt(credential.counter),
        transports: credential.transports ?? [],
        label,
      },
    });

    await recordAudit({
      event: "passkey_added",
      userId: auth.user.id,
      request,
    });

    return json({ ok: true });
  });
}
