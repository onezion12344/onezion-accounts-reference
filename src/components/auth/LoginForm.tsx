"use client";

import { startAuthentication } from "@simplewebauthn/browser";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/client";

const ERROR_MESSAGES: Record<string, string> = {
  github: "GitHub sign-in could not be completed. Try again.",
  github_state: "That GitHub sign-in link expired. Please try again.",
  github_unavailable: "GitHub sign-in is not configured on this instance.",
  account_unavailable: "This account is unavailable.",
};

type LoginResponse = { ok: boolean; mfa?: boolean };

export function LoginForm({
  githubEnabled,
  devMailbox,
  initialError,
}: {
  githubEnabled: boolean;
  devMailbox: boolean;
  initialError?: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(
    initialError
      ? ERROR_MESSAGES[initialError] ?? "Sign-in could not be completed."
      : "",
  );
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState<"password" | "otp" | "passkey" | null>(null);

  function finish(result: LoginResponse) {
    router.push(result.mfa ? "/login/mfa" : "/dashboard");
    router.refresh();
  }

  async function submitPassword(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy("password");
    try {
      const result = await apiRequest<LoginResponse>("/api/auth/password/login", {
        method: "POST",
        body: { email, password },
      });
      finish(result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Sign-in failed.");
    } finally {
      setBusy(null);
    }
  }

  async function emailCode() {
    setError("");
    setNotice("");
    if (!email) {
      setError("Enter your email address first.");
      return;
    }
    setBusy("otp");
    try {
      await apiRequest("/api/auth/otp/request", {
        method: "POST",
        body: { email },
      });
      router.push(`/verify?email=${encodeURIComponent(email)}`);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not send a code.",
      );
      setBusy(null);
    }
  }

  async function passkey() {
    setError("");
    setNotice("");
    setBusy("passkey");
    try {
      const { options } = await apiRequest<{
        options: Parameters<typeof startAuthentication>[0]["optionsJSON"];
      }>("/api/auth/passkey/options", { method: "POST" });
      const response = await startAuthentication({ optionsJSON: options });
      const result = await apiRequest<LoginResponse>(
        "/api/auth/passkey/verify",
        { method: "POST", body: { response } },
      );
      finish(result);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Passkey sign-in failed.",
      );
      setBusy(null);
    }
  }

  return (
    <>
      <form className="form" onSubmit={submitPassword}>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        {notice ? <p className="form-success">{notice}</p> : null}

        <label className="field">
          <span>Email</span>
          <input
            className="input"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>

        <label className="field">
          <span>password</span>
          <input
            className="input"
            type="password"
            name="password"
            autoComplete="current-password"
            placeholder="Your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <span className="hint">
            No password? Use an email code instead.
          </span>
        </label>

        <button
          className="btn btn-primary btn-block btn-lg"
          type="submit"
          disabled={busy !== null}
        >
          {busy === "password" ? "Signing in…" : "Sign in"}
        </button>

        <div className="divider">or</div>

        <button
          className="btn btn-block"
          type="button"
          onClick={emailCode}
          disabled={busy !== null}
        >
          {busy === "otp" ? "Sending code…" : "Email me a sign-in code"}
        </button>

        <div className="passkey-row">
          <button
            className="btn"
            type="button"
            onClick={passkey}
            disabled={busy !== null}
          >
            {busy === "passkey" ? "Waiting…" : "Use a passkey"}
          </button>
          {githubEnabled ? (
            <a className="btn" href="/api/auth/github/start">
              GitHub
            </a>
          ) : (
            <button className="btn" type="button" disabled title="Not configured">
              GitHub
            </button>
          )}
        </div>

        {devMailbox ? (
          <p className="form-note">
            Local demo: codes appear in the{" "}
            <a href="/dev/mailbox">mail outbox</a>.
          </p>
        ) : null}
      </form>

      <p className="auth-foot">
        New here? <Link href="/signup">Create an account</Link>
      </p>
    </>
  );
}
