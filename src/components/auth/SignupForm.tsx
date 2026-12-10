"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/client";

export function SignupForm() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await apiRequest("/api/auth/signup", {
        method: "POST",
        body: { displayName, email, password },
      });
      router.push(`/verify?email=${encodeURIComponent(email)}&from=signup`);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not create account.",
      );
      setBusy(false);
    }
  }

  return (
    <>
      <form className="form" onSubmit={submit}>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}

        <label className="field">
          <span>Name (optional)</span>
          <input
            className="input"
            type="text"
            name="name"
            autoComplete="name"
            maxLength={60}
            placeholder="Sam Rivera"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
          />
        </label>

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
            autoComplete="new-password"
            minLength={10}
            maxLength={128}
            placeholder="At least 10 characters"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          <span className="hint">
            Hashed with Argon2id. We never store the password itself.
          </span>
        </label>

        <button
          className="btn btn-primary btn-block btn-lg"
          type="submit"
          disabled={busy}
        >
          {busy ? "Creating account…" : "Create account"}
        </button>

        <p className="form-note">
          We ask for an email address and, optionally, a name. Nothing else.
          You will verify the email with a one-time code.
        </p>
      </form>

      <p className="auth-foot">
        Already have an account? <Link href="/login">Sign in</Link>
      </p>
    </>
  );
}
