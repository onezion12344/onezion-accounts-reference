import Link from "next/link";
import { Brand } from "./Brand";

const REPO_URL = "https://github.com/onezion12344/onezion-accounts-reference";

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="site-header">
        <div className="shell">
          <Brand />
          <nav className="nav" aria-label="Main">
            <Link href="/#features">Features</Link>
            <Link href="/#architecture">Architecture</Link>
            <a href={REPO_URL}>GitHub</a>
            <Link className="btn btn-ghost btn-sm" href="/login">
              Sign in
            </Link>
            <Link className="btn btn-primary btn-sm" href="/signup">
              Create account
            </Link>
          </nav>
        </div>
      </header>
      <main id="main">{children}</main>
      <footer className="site-footer">
        <div className="shell">
          <p>
            Built by OneZion Studio · MIT licensed · No analytics, no trackers.
          </p>
          <nav aria-label="Footer">
            <a href={REPO_URL}>Source</a>
            <Link href="/login">Sign in</Link>
            <Link href="/signup">Create account</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
