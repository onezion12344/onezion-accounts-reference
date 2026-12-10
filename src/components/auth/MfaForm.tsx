"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/client";

export function MfaForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await apiRequest("/api/auth/mfa/verify", {
        method: "POST",
        body: { code },
      });
      router.push("/dashboard");
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not verify the code.",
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

        <div className="notice">
          Enter the current code from your authenticator app, or one of your
          recovery codes.
        </div>

        <label className="field">
          <span>Two-factor or recovery code</span>
          <input
            className="input code-input"
            type="text"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="000000"
            maxLength={32}
            value={code}
            onChange={(event) => setCode(event.target.value)}
            required
            autoFocus
          />
          <span className="hint">
            Recovery codes look like <span className="mono">a1b2-c3d4-e5f6-7890</span>.
          </span>
        </label>

        <button
          className="btn btn-primary btn-block btn-lg"
          type="submit"
          disabled={busy || code.trim().length < 6}
        >
          {busy ? "Checking…" : "Continue"}
        </button>
      </form>

      <p className="auth-foot">
        Lost access? Use a recovery code, or <Link href="/login">start over</Link>.
      </p>
    </>
  );
}
