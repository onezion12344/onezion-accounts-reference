"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/client";

type VerifyResponse = { ok: boolean; mfa?: boolean };

export function VerifyForm({
  email,
  devMailbox,
}: {
  email: string;
  devMailbox: boolean;
}) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setInterval(() => {
      setResendIn((value) => Math.max(0, value - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendIn]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const result = await apiRequest<VerifyResponse>("/api/auth/otp/verify", {
        method: "POST",
        body: { email, code },
      });
      router.push(result.mfa ? "/login/mfa" : "/dashboard");
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not verify the code.",
      );
      setBusy(false);
    }
  }

  async function resend() {
    setError("");
    setNotice("");
    try {
      await apiRequest("/api/auth/otp/request", {
        method: "POST",
        body: { email },
      });
      setResendIn(60);
      setNotice("A new code is on its way.");
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not resend the code.",
      );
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
        {notice ? <p className="form-success">{notice}</p> : null}

        <div className="notice">
          Code sent to <strong>{email}</strong>. It expires in 10 minutes.
        </div>

        <label className="field">
          <span>6-digit code</span>
          <input
            className="input code-input"
            type="text"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            placeholder="000000"
            value={code}
            onChange={(event) =>
              setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
            }
            required
            autoFocus
          />
        </label>

        <button
          className="btn btn-primary btn-block btn-lg"
          type="submit"
          disabled={busy || code.length !== 6}
        >
          {busy ? "Verifying…" : "Verify and continue"}
        </button>

        <div className="row between">
          <button
            className="btn btn-ghost btn-sm"
            type="button"
            onClick={resend}
            disabled={resendIn > 0}
          >
            {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
          </button>
          {devMailbox ? (
            <a
              className="small"
              href={`/dev/mailbox?to=${encodeURIComponent(email)}`}
            >
              Open mail outbox
            </a>
          ) : null}
        </div>
      </form>

      <p className="auth-foot">
        Wrong address? <Link href="/login">Start over</Link>
      </p>
    </>
  );
}
