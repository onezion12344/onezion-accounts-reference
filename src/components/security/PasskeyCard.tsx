"use client";

import { startRegistration } from "@simplewebauthn/browser";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/client";
import { formatDateTime } from "@/lib/format";

type PasskeySummary = {
  id: string;
  label: string;
  createdAt: string;
  lastUsedAt: string | null;
};

export function PasskeyCard({
  passkeys,
}: {
  passkeys: PasskeySummary[];
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function addPasskey() {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const { options } = await apiRequest<{
        options: Parameters<typeof startRegistration>[0]["optionsJSON"];
      }>("/api/account/passkeys/options", { method: "POST" });
      const response = await startRegistration({ optionsJSON: options });
      await apiRequest("/api/account/passkeys/verify", {
        method: "POST",
        body: { response },
      });
      setNotice("Passkey added.");
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not add a passkey.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function removePasskey(id: string) {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await apiRequest(`/api/account/passkeys/${id}`, { method: "DELETE" });
      setNotice("Passkey removed.");
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not remove passkey.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card" id="passkeys">
      <div className="card-head">
        <div>
          <h2>Passkeys</h2>
          <p>
            Phishing-resistant sign-in with a device unlock. Passkeys are
            optional and can be removed at any time.
          </p>
        </div>
        <span className="badge">{passkeys.length}</span>
      </div>

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? <p className="form-success">{notice}</p> : null}

      {passkeys.length === 0 ? (
        <p className="form-note" style={{ marginBottom: 14 }}>
          No passkeys registered yet.
        </p>
      ) : (
        <div className="table-wrap" style={{ marginBottom: 16 }}>
          <table className="table">
            <thead>
              <tr>
                <th>Label</th>
                <th>Added</th>
                <th>Last used</th>
                <th className="actions">Action</th>
              </tr>
            </thead>
            <tbody>
              {passkeys.map((passkey) => (
                <tr key={passkey.id}>
                  <td className="strong">{passkey.label}</td>
                  <td>{formatDateTime(passkey.createdAt)}</td>
                  <td>
                    {passkey.lastUsedAt
                      ? formatDateTime(passkey.lastUsedAt)
                      : "Never"}
                  </td>
                  <td className="actions">
                    <button
                      className="btn btn-ghost btn-sm"
                      type="button"
                      onClick={() => removePasskey(passkey.id)}
                      disabled={busy}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <button
        className="btn"
        type="button"
        onClick={addPasskey}
        disabled={busy}
      >
        {busy ? "Waiting for device…" : "Add a passkey"}
      </button>
    </section>
  );
}
