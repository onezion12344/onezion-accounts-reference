"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/client";

export function DeleteAccountCard({
  hasPassword,
  totpEnabled,
}: {
  hasPassword: boolean;
  totpEnabled: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await apiRequest("/api/account/delete", {
        method: "POST",
        body: {
          confirm,
          currentPassword: hasPassword ? currentPassword : undefined,
          code: !hasPassword && totpEnabled ? code : undefined,
        },
      });
      router.push("/?deleted=1");
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not delete the account.",
      );
      setBusy(false);
    }
  }

  return (
    <section className="card danger-zone" id="delete">
      <div className="card-head">
        <div>
          <h2>Delete account</h2>
          <p>
            Permanently removes the account, sessions, passkeys, recovery codes
            and pending codes. Audit events are kept with a one-way subject
            hash, not your email.
          </p>
        </div>
      </div>

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      {open ? (
        <form className="form" onSubmit={submit}>
          <label className="field">
            <span>Type DELETE to confirm</span>
            <input
              className="input"
              type="text"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              placeholder="DELETE"
              required
            />
          </label>

          {hasPassword ? (
            <label className="field">
              <span>Current password</span>
              <input
                className="input"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                required
              />
            </label>
          ) : totpEnabled ? (
            <label className="field">
              <span>Two-factor or recovery code</span>
              <input
                className="input"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                required
              />
            </label>
          ) : null}

          <div className="row">
            <button
              className="btn btn-danger"
              type="submit"
              disabled={busy || confirm !== "DELETE"}
            >
              {busy ? "Deleting…" : "Permanently delete account"}
            </button>
            <button
              className="btn btn-ghost"
              type="button"
              onClick={() => {
                setOpen(false);
                setConfirm("");
                setError("");
              }}
              disabled={busy}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button
          className="btn btn-danger"
          type="button"
          onClick={() => setOpen(true)}
        >
          Delete this account
        </button>
      )}
    </section>
  );
}
