import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { DeleteAccountCard } from "@/components/security/DeleteAccountCard";
import { PasskeyCard } from "@/components/security/PasskeyCard";
import { PasswordCard } from "@/components/security/PasswordCard";
import { SessionList } from "@/components/security/SessionList";
import { TotpCard } from "@/components/security/TotpCard";
import { prisma } from "@/lib/db";
import { listActiveSessions, requireUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Security",
};

export const dynamic = "force-dynamic";

export default async function SecurityPage() {
  const { user, session } = await requireUser();

  const [sessions, passkeys] = await Promise.all([
    listActiveSessions(user.id),
    prisma.passkey.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <AppShell user={user} active="security">
      <div className="page-head">
        <div>
          <p className="eyebrow">Account security</p>
          <h1>Security settings</h1>
          <p>
            Sign-in methods, two-factor, devices and the destructive bits. Every
            change is written to the audit log.
          </p>
        </div>
        <span className="badge ok">
          <span className="dot" /> Protected
        </span>
      </div>

      <div className="security-grid">
        <PasswordCard hasPassword={Boolean(user.passwordHash)} />
        <TotpCard enabled={Boolean(user.totpEnabledAt)} />
      </div>

      <div className="section-title">
        <h2>Sign-in methods</h2>
      </div>
      <PasskeyCard
        passkeys={passkeys.map((passkey) => ({
          id: passkey.id,
          label: passkey.label,
          createdAt: passkey.createdAt.toISOString(),
          lastUsedAt: passkey.lastUsedAt?.toISOString() ?? null,
        }))}
      />

      <div className="section-title" id="sessions">
        <h2>Devices and sessions</h2>
      </div>
      <SessionList
        sessions={sessions.map((item) => ({
          id: item.id,
          deviceLabel: item.deviceLabel,
          createdAt: item.createdAt.toISOString(),
          lastSeenAt: item.lastSeenAt.toISOString(),
          current: item.id === session.id,
        }))}
      />

      <div className="section-title">
        <h2>Danger zone</h2>
      </div>
      <DeleteAccountCard
        hasPassword={Boolean(user.passwordHash)}
        totpEnabled={Boolean(user.totpEnabledAt)}
      />
    </AppShell>
  );
}
