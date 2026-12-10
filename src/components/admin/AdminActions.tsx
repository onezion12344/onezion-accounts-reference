"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/client";

export function UserSuspendButton({
  userId,
  suspended,
}: {
  userId: string;
  suspended: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function toggle() {
    setBusy(true);
    setError("");
    try {
      await apiRequest(`/api/admin/users/${userId}/suspend`, {
        method: "POST",
        body: { suspended: !suspended },
      });
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Action failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <span title={error || undefined}>
      <button
        className={`btn btn-sm ${suspended ? "" : "btn-ghost"}`}
        type="button"
        onClick={toggle}
        disabled={busy}
      >
        {busy ? "Working…" : suspended ? "Restore" : "Suspend"}
      </button>
      {error ? (
        <span className="form-error" style={{ display: "block", marginTop: 6 }}>
          {error}
        </span>
      ) : null}
    </span>
  );
}

export function SessionRevokeButton({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function revoke() {
    setBusy(true);
    setError("");
    try {
      await apiRequest(`/api/admin/sessions/${sessionId}`, {
        method: "DELETE",
      });
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span title={error || undefined}>
      <button
        className="btn btn-ghost btn-sm"
        type="button"
        onClick={revoke}
        disabled={busy}
      >
        {busy ? "Revoking…" : "Revoke"}
      </button>
      {error ? <span className="small muted">{error}</span> : null}
    </span>
  );
}
