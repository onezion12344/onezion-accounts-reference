"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/client";
import { formatDateTime } from "@/lib/format";

type SessionSummary = {
  id: string;
  deviceLabel: string;
  createdAt: string;
  lastSeenAt: string;
  current: boolean;
};

export function SessionList({
  sessions,
}: {
  sessions: SessionSummary[];
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const others = sessions.filter((session) => !session.current).length;

  async function revoke(id: string) {
    setError("");
    setNotice("");
    setBusy(id);
    try {
      await apiRequest(`/api/account/sessions/${id}`, { method: "DELETE" });
      setNotice("Session revoked.");
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not revoke session.",
      );
    } finally {
      setBusy(null);
    }
  }

  async function revokeOthers() {
    setError("");
    setNotice("");
    setBusy("others");
    try {
      const result = await apiRequest<{ revoked: number }>(
        "/api/account/sessions",
        { method: "DELETE" },
      );
      setNotice(
        result.revoked
          ? `${result.revoked} other session(s) revoked.`
          : "No other sessions to revoke.",
      );
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not revoke sessions.",
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="card" id="sessions">
      <div className="card-head">
        <div>
          <h2>Sessions</h2>
          <p>
            Each browser or device gets its own session. Revoke anything you do
            not recognise.
          </p>
        </div>
        {others > 0 ? (
          <button
            className="btn btn-sm"
            type="button"
            onClick={revokeOthers}
            disabled={busy !== null}
          >
            {busy === "others" ? "Revoking…" : "Revoke others"}
          </button>
        ) : null}
      </div>

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? <p className="form-success">{notice}</p> : null}

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Device</th>
              <th>Created</th>
              <th>Last seen</th>
              <th>Status</th>
              <th className="actions">Action</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((session) => (
              <tr key={session.id}>
                <td className="strong">{session.deviceLabel}</td>
                <td>{formatDateTime(session.createdAt)}</td>
                <td>{formatDateTime(session.lastSeenAt)}</td>
                <td>
                  {session.current ? (
                    <span className="badge ok">This device</span>
                  ) : (
                    <span className="badge">Active</span>
                  )}
                </td>
                <td className="actions">
                  {session.current ? (
                    <span className="muted small">Current</span>
                  ) : (
                    <button
                      className="btn btn-ghost btn-sm"
                      type="button"
                      onClick={() => revoke(session.id)}
                      disabled={busy !== null}
                    >
                      {busy === session.id ? "Revoking…" : "Revoke"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {sessions.length === 0 ? (
        <p className="empty">No active sessions.</p>
      ) : null}
    </section>
  );
}
