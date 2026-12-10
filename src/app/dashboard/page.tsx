import type { Metadata } from "next";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { auditLabel } from "@/lib/audit-labels";
import { prisma } from "@/lib/db";
import { listActiveSessions, requireUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Dashboard",
};

export const dynamic = "force-dynamic";

function formatDate(value: Date): string {
  return value.toISOString().replace("T", " ").slice(0, 16) + " UTC";
}

export default async function DashboardPage() {
  const { user, session } = await requireUser();

  const [sessions, passkeyCount, recentEvents] = await Promise.all([
    listActiveSessions(user.id),
    prisma.passkey.count({ where: { userId: user.id } }),
    prisma.auditEvent.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
  ]);

  const hasPassword = Boolean(user.passwordHash);
  const hasTotp = Boolean(user.totpEnabledAt);
  const verified = Boolean(user.emailVerifiedAt);

  const checks = [
    {
      title: "Email verified",
      done: verified,
      detail: verified
        ? user.email
        : "Verify your email to finish setting up the account.",
      href: verified ? undefined : "/verify",
      action: "Verify",
    },
    {
      title: "Password set",
      done: hasPassword,
      detail: hasPassword
        ? "You can sign in with your password and a second factor."
        : "You currently sign in with email codes only.",
      href: "/dashboard/security",
      action: hasPassword ? "Change" : "Set password",
    },
    {
      title: "Two-factor authentication",
      done: hasTotp,
      detail: hasTotp
        ? "TOTP is required after every primary sign-in."
        : "Add an authenticator app for a second factor.",
      href: "/dashboard/security",
      action: hasTotp ? "Manage" : "Enable",
    },
    {
      title: "Passkey",
      done: passkeyCount > 0,
      detail:
        passkeyCount > 0
          ? `${passkeyCount} passkey${passkeyCount === 1 ? "" : "s"} registered.`
          : "Register a passkey for phishing-resistant sign-in.",
      href: "/dashboard/security",
      action: passkeyCount > 0 ? "Manage" : "Add",
    },
  ];

  return (
    <AppShell user={user} active="dashboard">
      <div className="page-head">
        <div>
          <p className="eyebrow">Overview</p>
          <h1>
            {user.displayName ? `Hello, ${user.displayName}` : "Your account"}
          </h1>
          <p>
            A quick view of your sign-in methods, devices and recent security
            activity.
          </p>
        </div>
        <Link className="btn btn-primary" href="/dashboard/security">
          Review security
        </Link>
      </div>

      <div className="kpi-grid">
        <div className="kpi">
          <div className="label">Account</div>
          <div className="value">
            {verified ? "Verified" : "Pending"}
            <span className={`badge ${verified ? "ok" : "warn"}`}>
              {verified ? "Email" : "Check email"}
            </span>
          </div>
        </div>
        <div className="kpi">
          <div className="label">Password</div>
          <div className="value">
            {hasPassword ? "Argon2id" : "Not set"}
            <span className={`badge ${hasPassword ? "ok" : ""}`}>
              {hasPassword ? "Hashed" : "Optional"}
            </span>
          </div>
        </div>
        <div className="kpi">
          <div className="label">Two-factor</div>
          <div className="value">
            {hasTotp ? "Enabled" : "Off"}
            <span className={`badge ${hasTotp ? "ok" : "warn"}`}>
              {hasTotp ? "TOTP" : "Recommended"}
            </span>
          </div>
        </div>
        <div className="kpi">
          <div className="label">Active sessions</div>
          <div className="value">
            {sessions.length}
            <span className="badge">devices</span>
          </div>
        </div>
      </div>

      <div className="security-grid">
        <section className="card">
          <div className="card-head">
            <div>
              <h2>Security checklist</h2>
              <p>Finish the optional controls to harden the account.</p>
            </div>
          </div>
          <div className="checklist">
            {checks.map((check) => (
              <div className="check" key={check.title}>
                <span
                  className={`check-icon ${check.done ? "" : "todo"}`}
                  aria-hidden
                >
                  {check.done ? (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M5 12.5l4.5 4.5L19 7"
                        stroke="currentColor"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M12 5v14M5 12h14"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                      />
                    </svg>
                  )}
                </span>
                <div>
                  <div className="check-title">{check.title}</div>
                  <div className="check-sub">{check.detail}</div>
                </div>
                {check.href ? <Link href={check.href}>{check.action}</Link> : null}
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <div>
              <h2>Recent activity</h2>
              <p>Security events recorded for this account.</p>
            </div>
            <Link className="small" href="/dashboard/security#sessions">
              Sessions
            </Link>
          </div>
          {recentEvents.length === 0 ? (
            <p className="empty">No events yet.</p>
          ) : (
            <div className="timeline">
              {recentEvents.map((event) => (
                <div className="timeline-item" key={event.id}>
                  <div>
                    <div className="event">{auditLabel(event.event)}</div>
                    <div className="meta">
                      {event.device ?? "Unknown device"}
                    </div>
                  </div>
                  <time dateTime={event.createdAt.toISOString()}>
                    {formatDate(event.createdAt)}
                  </time>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="section-title" id="sessions">
        <h2>Active sessions</h2>
        <Link className="small" href="/dashboard/security">
          Manage devices
        </Link>
      </div>

      <section className="card flush">
        {sessions.length === 0 ? (
          <p className="empty">No active sessions.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Device</th>
                  <th>Created</th>
                  <th>Last seen</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {sessions.slice(0, 4).map((item) => (
                  <tr key={item.id}>
                    <td className="strong">{item.deviceLabel}</td>
                    <td>{formatDate(item.createdAt)}</td>
                    <td>{formatDate(item.lastSeenAt)}</td>
                    <td>
                      {item.id === session.id ? (
                        <span className="badge ok">This device</span>
                      ) : (
                        <span className="badge">Active</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AppShell>
  );
}
