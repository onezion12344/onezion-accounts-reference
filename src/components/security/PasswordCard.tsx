"use client";

import { useState } from "react";
import { apiRequest } from "@/lib/client";

export function PasswordCard({ hasPassword }: { hasPassword: boolean }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (newPassword !== confirm) {
      setError("The new password and confirmation do not match.");
      return;
    }
    setBusy(true);
    try {
      const result = await apiRequest<{
        otherSessionsRevoked?: number;
      }>("/api/account/password", {
        method: "POST",
        body: {
          currentPassword: hasPassword ? currentPassword : undefined,
          newPassword,
        },
      });
      setNotice(
        result.otherSessionsRevoked
          ? `password updated. ${result.otherSessionsRevoked} other session(s) were signed out.`
          : "password updated.",
      );
      setCurrentPassword("");
      setNewPassword("");
      setConfirm("");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not update password.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Password</h2>
          <p>
            {hasPassword
              ? "Change the password used for sign-in. Other sessions are revoked."
              : "You sign in with email codes today. Set a password as an alternative."}
          </p>
        </div>
        <span className={`badge ${hasPassword ? "ok" : ""}`}>
          {hasPassword ? "Set" : "Not set"}
        </span>
      </div>

      <form className="form" onSubmit={submit}>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        {notice ? <p className="form-success">{notice}</p> : null}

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
        ) : null}

        <label className="field">
          <span>New password</span>
          <input
            className="input"
            type="password"
            autoComplete="new-password"
            minLength={10}
            maxLength={128}
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            required
          />
          <span className="hint">At least 10 characters.</span>
        </label>

        <label className="field">
          <span>Confirm new password</span>
          <input
            className="input"
            type="password"
            autoComplete="new-password"
            minLength={10}
            maxLength={128}
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            required
          />
        </label>

        <button className="btn" type="submit" disabled={busy}>
          {busy
            ? "Saving…"
            : hasPassword
              ? "Change password"
              : "Set password"}
        </button>
      </form>
    </section>
  );
}
