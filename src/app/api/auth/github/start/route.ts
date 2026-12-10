import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { apiError, safeRoute } from "@/lib/api";
import { randomToken, signToken } from "@/lib/crypto";
import { githubEnabled } from "@/lib/env";
import { githubAuthorizeUrl, OAUTH_STATE_COOKIE } from "@/lib/github";
import { flowCookieOptions } from "@/lib/session";

const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;

export async function GET() {
  return safeRoute(async () => {
    if (!githubEnabled()) {
      return apiError(
        404,
        "not_enabled",
        "GitHub login is not enabled on this instance.",
      );
    }

    const state = randomToken(24);
    const token = signToken({ purpose: "oauth-state", state }, OAUTH_STATE_TTL_MS);
    const store = await cookies();
    store.set(
      OAUTH_STATE_COOKIE,
      token,
      flowCookieOptions(Math.floor(OAUTH_STATE_TTL_MS / 1000)),
    );

    return NextResponse.redirect(githubAuthorizeUrl(state));
  });
}
