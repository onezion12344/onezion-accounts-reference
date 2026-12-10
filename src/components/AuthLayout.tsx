import { Brand } from "./Brand";

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M5 12.5l4.5 4.5L19 7"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <Brand href="/" light />
        <div className="auth-pitch">
          <p className="eyebrow" style={{ color: "#77f2bc" }}>
            OneZion Accounts
          </p>
          <h2>Authentication you can actually read.</h2>
          <p>
            A reference implementation of the account layer: email codes,
            passkeys, TOTP, sessions and an audit trail that respects the
            people using it.
          </p>
          <ul className="auth-points">
            <li>
              <CheckIcon /> Argon2id password hashing
            </li>
            <li>
              <CheckIcon /> Hashed session and one-time tokens
            </li>
            <li>
              <CheckIcon /> Rate limits on every auth endpoint
            </li>
            <li>
              <CheckIcon /> No analytics, trackers or third-party scripts
            </li>
          </ul>
        </div>
        <p className="auth-aside-foot">
          Built by OneZion Studio · MIT licensed · Reference build, not a
          hosted service.
        </p>
      </aside>

      <main className="auth-main" id="main">
        <div className="auth-card">
          <div className="auth-mobile-brand">
            <Brand href="/" />
          </div>
          <h1>{title}</h1>
          <p className="sub">{subtitle}</p>
          {children}
        </div>
      </main>
    </div>
  );
}
