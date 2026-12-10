import { describe, expect, it, vi } from "vitest";
import {
  exchangeGithubCode,
  fetchGithubIdentity,
  githubAuthorizeUrl,
} from "@/lib/github";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("GitHub OAuth integration", () => {
  it("builds an authorisation URL with state and scopes", () => {
    const url = new URL(githubAuthorizeUrl("state-123"));
    expect(url.origin).toBe("https://github.com");
    expect(url.pathname).toBe("/login/oauth/authorize");
    expect(url.searchParams.get("client_id")).toBe("test-github-client-id");
    expect(url.searchParams.get("state")).toBe("state-123");
    expect(url.searchParams.get("redirect_uri")).toBe(
      "http://localhost:3000/api/auth/github/callback",
    );
    expect(url.searchParams.get("scope")).toBe("read:user user:email");
  });

  it("exchanges a code for an access token", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ access_token: "gho_test_token" }),
    );

    const token = await exchangeGithubCode(
      "code-123",
      fetchMock as unknown as typeof fetch,
    );

    expect(token).toBe("gho_test_token");
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://github.com/login/oauth/access_token");
    expect(init.method).toBe("POST");
    expect(String(init.body)).toContain('"code":"code-123"');
  });

  it("throws when GitHub rejects the code", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ error: "bad_verification_code" }),
    );

    await expect(
      exchangeGithubCode("bad", fetchMock as unknown as typeof fetch),
    ).rejects.toThrow();
  });

  it("picks the primary verified email", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/user/emails")) {
        return jsonResponse([
          { email: "old@example.com", primary: false, verified: true },
          { email: "Primary@Example.com", primary: true, verified: true },
          { email: "unverified@example.com", primary: false, verified: false },
        ]);
      }
      return jsonResponse({ id: 42, login: "sam", name: "Sam Rivera" });
    });

    const identity = await fetchGithubIdentity(
      "token",
      fetchMock as unknown as typeof fetch,
    );

    expect(identity).toEqual({
      githubId: "42",
      login: "sam",
      displayName: "Sam Rivera",
      email: "primary@example.com",
    });
  });

  it("refuses an account without a verified email", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/user/emails")) {
        return jsonResponse([
          { email: "unverified@example.com", primary: true, verified: false },
        ]);
      }
      return jsonResponse({ id: 7, login: "no-mail", name: null });
    });

    await expect(
      fetchGithubIdentity("token", fetchMock as unknown as typeof fetch),
    ).rejects.toThrow(/verified email/i);
  });
});
