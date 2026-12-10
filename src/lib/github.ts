import "server-only";
import { appUrl, getEnv, githubEnabled } from "./env";
import { normalizeEmail } from "./identity";

export const OAUTH_STATE_COOKIE = "oz_oauth_state";

export type GithubIdentity = {
  githubId: string;
  login: string;
  displayName: string | null;
  email: string;
};

type GithubTokenResponse = {
  access_token?: string;
  error?: string;
  error_description?: string;
};

type GithubUser = {
  id: number;
  login: string;
  name: string | null;
};

type GithubEmail = {
  email: string;
  primary: boolean;
  verified: boolean;
};

export function githubAuthorizeUrl(state: string): string {
  if (!githubEnabled()) {
    throw new Error("GitHub OAuth is not configured.");
  }

  const params = new URLSearchParams({
    client_id: getEnv().GITHUB_CLIENT_ID!,
    redirect_uri: `${appUrl()}/api/auth/github/callback`,
    scope: "read:user user:email",
    state,
    allow_signup: "true",
  });
  return `https://github.com/login/oauth/authorize?${params.toString()}`;
}

export async function exchangeGithubCode(
  code: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  if (!githubEnabled()) {
    throw new Error("GitHub OAuth is not configured.");
  }

  const response = await fetchImpl(
    "https://github.com/login/oauth/access_token",
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "User-Agent": "onezion-accounts-reference",
      },
      body: JSON.stringify({
        client_id: getEnv().GITHUB_CLIENT_ID,
        client_secret: getEnv().GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: `${appUrl()}/api/auth/github/callback`,
      }),
    },
  );

  if (!response.ok) {
    throw new Error(`GitHub token exchange failed with ${response.status}.`);
  }

  const payload = (await response.json()) as GithubTokenResponse;
  if (!payload.access_token) {
    throw new Error(
      payload.error_description || payload.error || "GitHub did not return a token.",
    );
  }
  return payload.access_token;
}

export async function fetchGithubIdentity(
  accessToken: string,
  fetchImpl: typeof fetch = fetch,
): Promise<GithubIdentity> {
  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${accessToken}`,
    "User-Agent": "onezion-accounts-reference",
    "X-GitHub-Api-Version": "2022-11-28",
  };

  const [userResponse, emailsResponse] = await Promise.all([
    fetchImpl("https://api.github.com/user", { headers }),
    fetchImpl("https://api.github.com/user/emails", { headers }),
  ]);

  if (!userResponse.ok || !emailsResponse.ok) {
    throw new Error("GitHub profile request failed.");
  }

  const user = (await userResponse.json()) as GithubUser;
  const emails = (await emailsResponse.json()) as GithubEmail[];
  const primary =
    emails.find((entry) => entry.primary && entry.verified) ??
    emails.find((entry) => entry.verified);

  if (!primary) {
    throw new Error("GitHub account has no verified email address.");
  }

  return {
    githubId: String(user.id),
    login: user.login,
    displayName: user.name || user.login,
    email: normalizeEmail(primary.email),
  };
}
