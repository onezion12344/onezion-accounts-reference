"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/client";

type SetupResponse = {
  secret: string;
  uri: string;
  qrDataUrl: string;
};

export function TotpCard({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [setup, setSetup] = useState<SetupResponse | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [code, setCode] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  function reset() {
    setSetup(null);
    setRecoveryCodes(null);
    setCode("");
    setError("");
  }

  async function startSetup() {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const result = await apiRequest<SetupResponse>("/api/account/totp/setup", {
        method: "POST",
      });
      setSetup(result);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not start two-factor setup.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function enable(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await apiRequest<{ recoveryCodes: string[] }>(
        "/api/account/totp/enable",
        { method: "POST", body: { code } },
      );
      setRecoveryCodes(result.recoveryCodes);
      setSetup(null);
      setCode("");
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not enable TOTP.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function disable(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await apiRequest("/api/account/totp/disable", {
        method: "POST",
        body: { code: disableCode },
      });
      setDisableCode("");
      setNotice("Two-factor authentication is off.");
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not disable TOTP.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function copyCodes() {
    if (!recoveryCodes) return;
    try {
      await navigator.clipboard.writeText(recoveryCodes.join("\n"));
      setNotice("Recovery codes copied.");
    } catch {
      setError("Copy failed. Select the codes and copy them manually.");
    }
  }

  function downloadCodes() {
    if (!recoveryCodes) return;
    const blob = new Blob(
      [
        "OneZion Accounts recovery codes\n",
        "Each code works once.\n\n",
        recoveryCodes.join("\n"),
        "\n",
      ],
      { type: "text/plain" },
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "onezion-recovery-codes.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Two-factor authentication</h2>
          <p>
            TOTP codes from any authenticator app, plus ten one-time recovery
            codes.
          </p>
        </div>
        <span className={`badge ${enabled ? "ok" : "warn"}`}>
          {enabled ? "Enabled" : "Off"}
        </span>
      </div>

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? <p className="form-success">{notice}</p> : null}

      {enabled ? (
        <form className="form" onSubmit={disable}>
          <p className="form-note">
            Disabling removes the secret and all unused recovery codes. You can
            set it up again at any time.
          </p>
          <label className="field">
            <span>Authenticator or recovery code</span>
            <input
              className="input"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
              value={disableCode}
              onChange={(event) => setDisableCode(event.target.value)}
              required
            />
          </label>
          <button className="btn btn-danger" type="submit" disabled={busy}>
            {busy ? "Disabling…" : "Disable two-factor"}
          </button>
        </form>
      ) : recoveryCodes ? (
        <div>
          <p className="notice ok">
            Two-factor is on. Store these recovery codes somewhere safe — they
            are shown once.
          </p>
          <div className="recovery-grid">
            {recoveryCodes.map((recoveryCode) => (
              <span className="recovery-code" key={recoveryCode}>
                {recoveryCode}
              </span>
            ))}
          </div>
          <div className="row">
            <button className="btn" type="button" onClick={copyCodes}>
              Copy codes
            </button>
            <button className="btn" type="button" onClick={downloadCodes}>
              Download .txt
            </button>
            <button className="btn btn-ghost" type="button" onClick={reset}>
              Done
            </button>
          </div>
        </div>
      ) : setup ? (
        <form className="form" onSubmit={enable}>
          <p className="form-note">
            Scan the QR code with your authenticator app, then enter the current
            six-digit code.
          </p>
          <div className="row" style={{ alignItems: "flex-start" }}>
            {/* Data URL generated server-side by qrcode; no external request. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="qr"
              src={setup.qrDataUrl}
              alt="QR code for authenticator setup"
              width={200}
              height={200}
            />
            <div className="grow">
              <p className="field">
                <span>Manual setup key</span>
              </p>
              <div className="secret-box">
                <code>{setup.secret}</code>
              </div>
              <label className="field mt-2">
                <span>Verification code</span>
                <input
                  className="input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="000000"
                  maxLength={6}
                  value={code}
                  onChange={(event) =>
                    setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  required
                />
              </label>
            </div>
          </div>
          <div className="row">
            <button
              className="btn btn-primary"
              type="submit"
              disabled={busy || code.length !== 6}
            >
              {busy ? "Verifying…" : "Enable two-factor"}
            </button>
            <button
              className="btn btn-ghost"
              type="button"
              onClick={reset}
              disabled={busy}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div>
          <p className="form-note" style={{ marginBottom: 14 }}>
            You will need an authenticator app such as 1Password, Google
            Authenticator or Aegis.
          </p>
          <button
            className="btn btn-primary"
            type="button"
            onClick={startSetup}
            disabled={busy}
          >
            {busy ? "Starting…" : "Set up two-factor"}
          </button>
        </div>
      )}
    </section>
  );
}
