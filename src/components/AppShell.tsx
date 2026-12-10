import type { User } from "@prisma/client";
import Link from "next/link";
import { Brand } from "./Brand";
import { LogoutButton } from "./LogoutButton";

export function AppShell({
  user,
  active,
  children,
}: {
  user: User;
  active: "dashboard" | "security" | "admin";
  children: React.ReactNode;
}) {
  const initial = (user.displayName || user.email).slice(0, 1).toUpperCase();

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="shell">
          <Brand href="/dashboard" />
          <nav className="app-nav" aria-label="Account">
            <Link
              className={active === "dashboard" ? "active" : undefined}
              href="/dashboard"
            >
              Overview
            </Link>
            <Link
              className={active === "security" ? "active" : undefined}
              href="/dashboard/security"
            >
              Security
            </Link>
            {user.role === "ADMIN" ? (
              <Link
                className={active === "admin" ? "active" : undefined}
                href="/admin"
              >
                Admin
              </Link>
            ) : null}
          </nav>
          <div className="app-user">
            <div className="user-chip">
              <span className="avatar" aria-hidden>
                {initial}
              </span>
              <span className="who">
                <strong>{user.displayName || "Account"}</strong>
                <span>{user.email}</span>
              </span>
            </div>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="app-main" id="main">
        <div className="shell">{children}</div>
      </main>
    </div>
  );
}
