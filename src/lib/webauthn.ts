import "server-only";
import { cookies } from "next/headers";
import { signToken, verifySignedToken } from "./crypto";
import { flowCookieOptions } from "./session";

const CHALLENGE_TTL_MS = 5 * 60 * 1000;

export type WebAuthnFlow = "register" | "authenticate";

const COOKIE_NAMES: Record<WebAuthnFlow, string> = {
  register: "oz_wa_register",
  authenticate: "oz_wa_auth",
};

function purposeFor(flow: WebAuthnFlow): string {
  return `webauthn-${flow}`;
}

export async function setWebAuthnChallenge(
  flow: WebAuthnFlow,
  challenge: string,
  userId?: string,
): Promise<void> {
  const token = signToken(
    { purpose: purposeFor(flow), challenge, uid: userId },
    CHALLENGE_TTL_MS,
  );
  const store = await cookies();
  store.set(
    COOKIE_NAMES[flow],
    token,
    flowCookieOptions(Math.floor(CHALLENGE_TTL_MS / 1000)),
  );
}

/** Reads and clears the challenge cookie, so each one can be used once. */
export async function takeWebAuthnChallenge(
  flow: WebAuthnFlow,
): Promise<{ challenge: string; userId?: string } | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAMES[flow])?.value;
  store.set(COOKIE_NAMES[flow], "", flowCookieOptions(0));

  const payload = verifySignedToken<{ challenge?: string; uid?: string }>(
    token,
    purposeFor(flow),
  );
  if (!payload?.challenge) return null;

  return {
    challenge: payload.challenge,
    userId: typeof payload.uid === "string" ? payload.uid : undefined,
  };
}
