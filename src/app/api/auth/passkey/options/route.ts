import { NextRequest } from "next/server";
import { generateAuthenticationOptions } from "@simplewebauthn/server";
import { json, safeRoute } from "@/lib/api";
import { rpID } from "@/lib/env";
import { limitRequest, requestIp } from "@/lib/rate-limit";
import { RATE_LIMITS } from "@/lib/rate-limit-core";
import { setWebAuthnChallenge } from "@/lib/webauthn";

export async function POST(request: NextRequest) {
  return safeRoute(async () => {
    const limited = await limitRequest(
      request,
      "passkey:auth:options:ip",
      requestIp(request),
      RATE_LIMITS.passkeyIp,
    );
    if (limited) return limited;

    const options = await generateAuthenticationOptions({
      rpID: rpID(),
      userVerification: "required",
    });

    await setWebAuthnChallenge("authenticate", options.challenge);
    return json({ options });
  });
}
