import type { Metadata } from "next";
import Link from "next/link";
import { PublicShell } from "@/components/PublicShell";

export const metadata: Metadata = {
  title: "OneZion Accounts — accounts, passkeys and 2FA reference",
  description:
    "A production-quality open-source reference implementation of email OTP, passkeys, TOTP two-factor authentication, sessions, audit logs and privacy-first account management.",
};

const REPO_URL = "https://github.com/onezion12344/onezion-accounts-reference";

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

const features = [
  {
    title: "Email OTP",
    body: "Six-digit codes hashed with a server key, ten-minute expiry, attempt limits and a resend cooldown.",
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden>
        <rect x="3" y="5" width="18" height="14" rx="3" stroke="currentColor" strokeWidth="1.8" />
        <path d="M4 7l8 6 8-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: "Passkeys",
    body: "WebAuthn registration and discoverable sign-in, with credential counters and per-device labels.",
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden>
        <circle cx="8" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
        <path d="M12 12h9M17 12v3M20 12v2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: "TOTP 2FA",
    body: "RFC 6238 codes in any authenticator app, encrypted secrets at rest and ten one-time recovery codes.",
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden>
        <rect x="3" y="3" width="7" height="7" rx="2" stroke="currentColor" strokeWidth="1.8" />
        <rect x="14" y="3" width="7" height="7" rx="2" stroke="currentColor" strokeWidth="1.8" />
        <rect x="3" y="14" width="7" height="7" rx="2" stroke="currentColor" strokeWidth="1.8" />
        <path d="M14 14h3v3h-3zM20 14v3M17 20h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: "Session control",
    body: "Hashed session tokens, HttpOnly cookies, a device list, per-session revoke and revoke-all-others.",
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden>
        <rect x="3" y="4" width="18" height="13" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
        <path d="M8 21h8M12 17v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: "Audit trail",
    body: "Security events with keyed IP and subject hashes. The log stays useful after an account is deleted.",
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M5 4h14v16H5z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M8.5 8h7M8.5 12h7M8.5 16h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: "Rate limiting",
    body: "Fixed-window counters in Postgres, applied per IP and per identity on every auth endpoint.",
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden>
        <circle cx="12" cy="13" r="8" stroke="currentColor" strokeWidth="1.8" />
        <path d="M12 9v4l2.5 2M9 2h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: "Privacy by design",
    body: "Email is the only required identifier. No trackers, no analytics, no third-party scripts, real deletion.",
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M12 3l7 3v6c0 4.2-2.9 7.4-7 9-4.1-1.6-7-4.8-7-9V6l7-3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M9 11.5l2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    title: "Admin panel",
    body: "A deliberately small operator view: users, active sessions, suspend and restore, recent audit events.",
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden>
        <circle cx="9" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.8" />
        <path d="M3.5 19c.6-3 2.8-4.6 5.5-4.6S14 16 14.6 19M16 8h5M18.5 5.5v5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
];

export default function HomePage() {
  return (
    <PublicShell>
      <section className="hero">
        <div className="shell">
          <div className="hero-copy">
            <p className="eyebrow">Open-source reference · OneZion Studio</p>
            <h1>
              Accounts that are <em>boring to break.</em>
            </h1>
            <p className="lede">
              Email OTP, passkeys, TOTP two-factor, session control and a
              privacy-first audit trail — implemented end to end in Next.js,
              Postgres and TypeScript. Read it, run it, adapt it.
            </p>
            <div className="hero-actions">
              <Link className="btn btn-primary btn-lg" href="/signup">
                Create an account
              </Link>
              <a className="btn btn-ghost btn-lg" href={REPO_URL}>
                Read the source ↗
              </a>
            </div>
            <div className="hero-meta">
              <span>
                <CheckIcon /> No trackers
              </span>
              <span>
                <CheckIcon /> No third-party scripts
              </span>
              <span>
                <CheckIcon /> MIT licensed
              </span>
            </div>
          </div>

          <div className="hero-panel" aria-hidden>
            <div className="hero-panel-inner">
              <div className="hero-panel-head">
                <strong>Sign-in controls</strong>
                <span className="badge ok">
                  <span className="dot" /> 4 of 4
                </span>
              </div>
              <div className="status-list">
                <div className="status-row">
                  <span className="status-icon">
                    <CheckIcon />
                  </span>
                  <div>
                    <div className="status-title">Email OTP verified</div>
                    <div className="status-sub">Hashed code · expires in 10 min</div>
                  </div>
                  <span className="badge ok">Active</span>
                </div>
                <div className="status-row">
                  <span className="status-icon">
                    <CheckIcon />
                  </span>
                  <div>
                    <div className="status-title">TOTP second factor</div>
                    <div className="status-sub">Authenticator app · recovery codes ready</div>
                  </div>
                  <span className="badge ok">On</span>
                </div>
                <div className="status-row">
                  <span className="status-icon alt">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
                      <circle cx="8" cy="12" r="4" stroke="currentColor" strokeWidth="2" />
                      <path d="M12 12h9M17 12v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                  </span>
                  <div>
                    <div className="status-title">Passkey registered</div>
                    <div className="status-sub">MacBook · platform authenticator</div>
                  </div>
                  <span className="badge">1 key</span>
                </div>
                <div className="status-row">
                  <span className="status-icon alt">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
                      <rect x="4" y="5" width="16" height="12" rx="2" stroke="currentColor" strokeWidth="2" />
                      <path d="M9 21h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                  </span>
                  <div>
                    <div className="status-title">Sessions reviewed</div>
                    <div className="status-sub">2 devices · 0 stale sessions</div>
                  </div>
                  <span className="badge">Clean</span>
                </div>
              </div>
              <div className="hero-foot">
                <span>Audit log · rate limits · secure cookies</span>
                <span className="mono">v1.0</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="features">
        <div className="shell">
          <div className="section-head">
            <p className="eyebrow">What is inside</p>
            <h2>Every control a small product actually needs.</h2>
            <p>
              Not an identity vendor and not a framework — a compact, readable
              implementation you can put in front of a client or use as the
              starting point for the next build.
            </p>
          </div>
          <div className="feature-grid">
            {features.map((feature) => (
              <article className="feature" key={feature.title}>
                <div className="icon">{feature.icon}</div>
                <h3>{feature.title}</h3>
                <p>{feature.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section tight" id="architecture">
        <div className="shell">
          <div className="split">
            <div>
              <p className="eyebrow">How it fits together</p>
              <h2 style={{ fontSize: "clamp(1.8rem, 3.4vw, 2.5rem)" }}>
                A thin server, a real database, no magic.
              </h2>
              <p className="muted" style={{ marginTop: 14, fontSize: 16 }}>
                Next.js route handlers own the auth flows. Prisma talks to
                Postgres. Argon2id comes from a native Rust binding; WebAuthn
                and TOTP are the standard libraries. Every decision is visible
                in the repository.
              </p>
              <ul className="auth-points" style={{ marginTop: 22 }}>
                <li style={{ color: "var(--ink-soft)" }}>
                  <CheckIcon /> Email OTP and password login with Argon2id
                </li>
                <li style={{ color: "var(--ink-soft)" }}>
                  <CheckIcon /> Optional passkeys and TOTP with recovery codes
                </li>
                <li style={{ color: "var(--ink-soft)" }}>
                  <CheckIcon /> Hashed session tokens, secure cookies, revoke by device
                </li>
                <li style={{ color: "var(--ink-soft)" }}>
                  <CheckIcon /> GitHub OAuth integration with mocked tests
                </li>
              </ul>
              <div className="row mt-3">
                <a className="btn" href={`${REPO_URL}#architecture`}>
                  Architecture notes
                </a>
                <a className="btn btn-ghost" href={REPO_URL}>
                  Browse the code ↗
                </a>
              </div>
            </div>

            <div className="code-card">
              <div className="c"># HTTP surface</div>
              <div>
                <span className="k">POST</span> /api/auth/signup
              </div>
              <div>
                <span className="k">POST</span> /api/auth/otp/request
              </div>
              <div>
                <span className="k">POST</span> /api/auth/otp/verify
              </div>
              <div>
                <span className="k">POST</span> /api/auth/password/login
              </div>
              <div>
                <span className="k">POST</span> /api/auth/mfa/verify
              </div>
              <div>
                <span className="k">POST</span> /api/auth/passkey/options
              </div>
              <div>
                <span className="k">GET&nbsp;</span> /api/auth/github/start
              </div>
              <div>
                <span className="k">DEL&nbsp;</span> /api/account/sessions/:id
              </div>
              <div>
                <span className="k">POST</span> /api/account/delete
              </div>
              <div className="c" style={{ marginTop: 10 }}>
                # Postgres tables
              </div>
              <div>User · Session · Passkey · RecoveryCode</div>
              <div>EmailOtp · GithubAccount · AuditEvent</div>
              <div>RateLimitBucket · DevMail</div>
            </div>
          </div>
        </div>
      </section>

      <section className="section tight">
        <div className="shell">
          <div className="cta-band">
            <p className="eyebrow" style={{ color: "#77f2bc" }}>
              Try the real thing
            </p>
            <h2>Sign up with an email address. That is all we ask for.</h2>
            <p>
              The demo instance sends a one-time code through the local console
              transport. No real user data belongs here — this is a reference
              build, not a hosted identity service.
            </p>
            <div className="row mt-3">
              <Link className="btn btn-primary btn-lg" href="/signup">
                Create an account
              </Link>
              <Link className="btn btn-ghost btn-lg" href="/login">
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
