import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import {
  SessionRevokeButton,
  UserSuspendButton,
} from "@/components/admin/AdminActions";
import { auditLabel } from "@/lib/audit-labels";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = {
  title: "Admin",
};

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const { user: admin } = await requireAdmin();
  const now = new Date();
  const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const [users, sessions, events, userCount, adminCount, sessionCount, eventCount] =
    await Promise.all([
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        take: 25,
        select: {
          id: true,
          email: true,
          displayName: true,
          role: true,
          emailVerifiedAt: true,
          totpEnabledAt: true,
          disabledAt: true,
          createdAt: true,
          _count: {
            select: {
              sessions: {
                where: { revokedAt: null, expiresAt: { gt: now } },
              },
              passkeys: true,
            },
          },
        },
      }),
      prisma.session.findMany({
        where: { revokedAt: null, expiresAt: { gt: now } },
        orderBy: { lastSeenAt: "desc" },
        take: 15,
        include: {
          user: { select: { id: true, email: true } },
        },
      }),
      prisma.auditEvent.findMany({
        orderBy: { createdAt: "desc" },
        take: 20,
        include: {
          user: { select: { email: true } },
        },
      }),
      prisma.user.count(),
      prisma.user.count({ where: { role: "ADMIN" } }),
      prisma.session.count({
        where: { revokedAt: null, expiresAt: { gt: now } },
      }),
      prisma.auditEvent.count({ where: { createdAt: { gt: dayAgo } } }),
    ]);

  return (
    <AppShell user={admin} active="admin">
      <div className="page-head">
        <div>
          <p className="eyebrow">Operator view</p>
          <h1>Admin</h1>
          <p>
            A deliberately small panel: people, live sessions and the recent
            audit trail. No impersonation and no access to secrets.
          </p>
        </div>
        <span className="badge ok">Admin</span>
      </div>

      <div className="kpi-grid">
        <div className="kpi">
          <div className="label">Users</div>
          <div className="value">{userCount}</div>
        </div>
        <div className="kpi">
          <div className="label">Admins</div>
          <div className="value">{adminCount}</div>
        </div>
        <div className="kpi">
          <div className="label">Active sessions</div>
          <div className="value">{sessionCount}</div>
        </div>
        <div className="kpi">
          <div className="label">Audit events · 24h</div>
          <div className="value">{eventCount}</div>
        </div>
      </div>

      <div className="section-title">
        <h2>Users</h2>
        <span className="muted small">Latest 25</span>
      </div>
      <section className="card flush">
        <div className="table-wrap">
          <table className="table" data-testid="admin-users">
            <thead>
              <tr>
                <th>Email</th>
                <th>Role</th>
                <th>2FA</th>
                <th>Passkeys</th>
                <th>Sessions</th>
                <th>Created</th>
                <th>Status</th>
                <th className="actions">Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((account) => (
                <tr key={account.id}>
                  <td>
                    <div className="strong">{account.email}</div>
                    {account.displayName ? (
                      <div className="muted small">{account.displayName}</div>
                    ) : null}
                  </td>
                  <td>
                    <span
                      className={`badge ${account.role === "ADMIN" ? "ok" : ""}`}
                    >
                      {account.role}
                    </span>
                  </td>
                  <td>
                    {account.totpEnabledAt ? (
                      <span className="badge ok">On</span>
                    ) : (
                      <span className="badge">Off</span>
                    )}
                  </td>
                  <td>{account._count.passkeys}</td>
                  <td>{account._count.sessions}</td>
                  <td>{formatDateTime(account.createdAt)}</td>
                  <td>
                    {account.disabledAt ? (
                      <span className="badge danger">Suspended</span>
                    ) : account.emailVerifiedAt ? (
                      <span className="badge ok">Active</span>
                    ) : (
                      <span className="badge warn">Unverified</span>
                    )}
                  </td>
                  <td className="actions">
                    {account.id === admin.id ? (
                      <span className="muted small">You</span>
                    ) : (
                      <UserSuspendButton
                        userId={account.id}
                        suspended={Boolean(account.disabledAt)}
                      />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {users.length === 0 ? <p className="empty">No users yet.</p> : null}
      </section>

      <div className="section-title">
        <h2>Active sessions</h2>
        <span className="muted small">Latest 15</span>
      </div>
      <section className="card flush">
        <div className="table-wrap">
          <table className="table" data-testid="admin-sessions">
            <thead>
              <tr>
                <th>User</th>
                <th>Device</th>
                <th>Created</th>
                <th>Last seen</th>
                <th className="actions">Action</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((session) => (
                <tr key={session.id}>
                  <td className="strong">{session.user.email}</td>
                  <td>{session.deviceLabel}</td>
                  <td>{formatDateTime(session.createdAt)}</td>
                  <td>{formatDateTime(session.lastSeenAt)}</td>
                  <td className="actions">
                    <SessionRevokeButton sessionId={session.id} />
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

      <div className="section-title">
        <h2>Audit log</h2>
        <span className="muted small">Latest 20 · IP addresses are keyed hashes</span>
      </div>
      <section className="card flush">
        <div className="table-wrap">
          <table className="table" data-testid="admin-audit">
            <thead>
              <tr>
                <th>When</th>
                <th>Event</th>
                <th>Subject</th>
                <th>Device</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id}>
                  <td className="nowrap">{formatDateTime(event.createdAt)}</td>
                  <td className="strong">{auditLabel(event.event)}</td>
                  <td>
                    {event.user?.email ??
                      (event.subjectHash ? (
                        <span className="muted">
                          deleted · {event.subjectHash.slice(0, 10)}
                        </span>
                      ) : (
                        <span className="muted">anonymous</span>
                      ))}
                  </td>
                  <td>{event.device ?? "—"}</td>
                  <td className="muted small">
                    {event.metadata
                      ? JSON.stringify(event.metadata).slice(0, 80)
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {events.length === 0 ? (
          <p className="empty">No audit events yet.</p>
        ) : null}
      </section>
    </AppShell>
  );
}
