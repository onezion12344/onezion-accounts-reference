import { NextRequest } from "next/server";
import type { AuthenticatorTransportFuture } from "@simplewebauthn/server";
import { generateRegistrationOptions } from "@simplewebauthn/server";
import { apiError, json, safeRoute } from "@/lib/api";
import { prisma } from "@/lib/db";
import { rpID } from "@/lib/env";
import { limitRequest, requestIp } from "@/lib/rate-limit";
import { RATE_LIMITS } from "@/lib/rate-limit-core";
import { getAuthContext } from "@/lib/session";
import { setWebAuthnChallenge } from "@/lib/webauthn";

export async function POST(request: NextRequest) {
  return safeRoute(async () => {
    const auth = await getAuthContext();
    if (!auth) {
      return apiError(401, "unauthenticated", "Sign in required.");
    }

    const limited = await limitRequest(
      request,
      "passkey:register:ip",
      requestIp(request),
      RATE_LIMITS.passkeyIp,
    );
    if (limited) return limited;

    const existing = await prisma.passkey.findMany({
      where: { userId: auth.user.id },
      select: { credentialId: true, transports: true },
    });

    const options = await generateRegistrationOptions({
      rpName: "OneZion Accounts",
      rpID: rpID(),
      userName: auth.user.email,
      userDisplayName: auth.user.displayName ?? auth.user.email,
      userID: new TextEncoder().encode(auth.user.id),
      attestationType: "none",
      excludeCredentials: existing.map((passkey) => ({
        id: passkey.credentialId,
        transports: passkey.transports as AuthenticatorTransportFuture[],
      })),
      authenticatorSelection: {
        residentKey: "preferred",
        userVerification: "preferred",
      },
    });

    await setWebAuthnChallenge("register", options.challenge, auth.user.id);
    return json({ options });
  });
}
