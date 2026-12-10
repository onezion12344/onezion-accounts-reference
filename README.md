# OneZion Accounts

A production-quality reference implementation of the account layer: email OTP,
password login with Argon2id, optional passkeys, TOTP two-factor
authentication, session control, an audit trail and a small admin panel.

Built by [OneZion Studio](https://github.com/onezion12344) as a portfolio case
study and a reusable base for client work. MIT licensed.

[![CI](https://github.com/onezion12344/onezion-accounts-reference/actions/workflows/ci.yml/badge.svg)](https://github.com/onezion12344/onezion-accounts-reference/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-0c7a53.svg)](LICENSE)

> This repository is a reference build, not a hosted identity service. Do not
> put real user data into a demo instance. Production deployment is
> intentionally out of scope for this version.

---

## Screenshots

| Landing | Sign in |
| --- | --- |
| ![Landing page](screenshots/01-landing.png) | ![Sign-in page](screenshots/02-login.png) |

| Account overview | Security settings |
| --- | --- |
| ![Dashboard](screenshots/03-dashboard.png) | ![Security settings](screenshots/04-security.png) |

![Admin panel](screenshots/05-admin.png)

The screenshots are captured by the end-to-end suite on every CI run and
uploaded as an artifact; the copies in `screenshots/` are the ones CI produced
for the commit shown here.

## What is included

- **Email OTP signup / sign-in** — six-digit codes, HMAC-hashed at rest,
  10-minute expiry, five attempts, resend cooldown, generic responses that do
  not reveal whether an account exists.
- **Password sign-in** — Argon2id (19 MiB, 2 iterations, 1 lane), a dummy hash
  on unknown accounts to keep timing flat, and a password policy of 10–128
  characters.
- **Optional passkeys** — WebAuthn registration and discoverable sign-in with
  `@simplewebauthn`, required user verification, stored counters and one-time
  signed challenge cookies.
- **TOTP two-factor** — RFC 6238 codes from any authenticator app, encrypted
  shared secrets at rest, ten single-use recovery codes, and TOTP required for
  every primary sign-in method when enabled.
- **Sessions** — random 256-bit tokens stored as SHA-256 hashes, HttpOnly
  SameSite=Lax cookies, a device list with revoke-one and revoke-others.
- **Audit log** — sign-in, MFA, passkey, session and admin events with keyed IP
  and subject hashes; events survive account deletion without retaining the
  account.
- **Rate limiting** — fixed-window counters in PostgreSQL, applied per IP and
  per identity on every auth endpoint.
- **Admin panel** — users, active sessions, suspend/restore, session revoke and
  the recent audit trail. No impersonation and no secret access.
- **GitHub OAuth login** — a real third-party API integration that is enabled
  with env keys and mocked in unit tests.
- **Privacy by design** — email is the only required identifier, no trackers,
  no analytics, no third-party scripts, and real account deletion.

## Architecture

```mermaid
flowchart LR
  B[Browser] -->|HTTPS + HttpOnly cookies| N[Next.js 15 App Router]
  N -->|Server Components| P[(PostgreSQL 16)]
  N -->|Route Handlers| P
  N -->|TOTP / WebAuthn / sessions| N
  N -->|console transport or Resend| E[Email]
  N -->|OAuth 2.0| G[GitHub API]
  A[Admin] -->|role-gated pages| N
```

A request is handled by a server component (read path) or a route handler
(write path). Both talk to PostgreSQL through Prisma. Auth state lives in a
single session cookie; short-lived flow state (MFA ticket, WebAuthn challenge,
OAuth state) lives in HMAC-signed, HttpOnly cookies. No auth data is kept in
`localStorage` and no client-side SDK is loaded.

```mermaid
sequenceDiagram
  participant U as User
  participant A as App
  participant D as PostgreSQL
  U->>A: POST /api/auth/otp/request
  A->>D: store keyed code hash (10 min)
  A-->>U: email with six-digit code
  U->>A: POST /api/auth/otp/verify
  A->>D: consume code; create user if new
  alt TOTP enabled
    A-->>U: signed MFA ticket (10 min)
    U->>A: TOTP or recovery code
    A->>D: consume recovery code, if used
  end
  A->>D: create session (token hash)
  A-->>U: Set-Cookie: oz_session
```

### Five-line summary

1. Next.js 15 App Router + TypeScript serves both UI and JSON auth routes.
2. Prisma 6 models users, sessions, passkeys, OTPs, recovery codes, audit and
   rate-limit buckets in PostgreSQL 16.
3. Argon2id, WebAuthn and TOTP are handled by focused libraries; secrets,
   tokens, codes and IP addresses are hashed or encrypted before storage.
4. Every mutation checks same-origin, applies a PostgreSQL rate limit and
   writes a privacy-preserving audit event.
5. Unit tests cover the security primitives; Playwright exercises signup, OTP,
   password login, TOTP, recovery codes, session revoke, admin actions and
   account deletion against a real database.

## Quick start (Docker)

```bash
cp .env.example .env
# Replace AUTH_SECRET with: openssl rand -base64 48
docker compose up --build
```

Open <http://localhost:3000>. Database migrations run automatically on
container start. To make an admin, set `ADMIN_EMAILS` in `.env` **before** the
account is first created.

Local email uses the console transport: codes are printed to the container logs
and appear at <http://localhost:3000/dev/mailbox> while
`DEV_MAILBOX_ENABLED=true`. That page is a development tool and must never be
enabled in production.

To seed a local admin after the stack is up:

```bash
docker compose exec app npx prisma db seed
# requires SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD, see .env.example
```

## Local development

Requirements: Node.js 22, PostgreSQL 16.

```bash
npm ci
cp .env.example .env
# start only the database from compose, or point DATABASE_URL at your own
docker compose up -d db
npx prisma migrate deploy
npm run dev
```

Useful scripts:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Next.js development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint (flat config, Next core web vitals) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit tests |
| `npm run test:e2e` | Playwright suite; needs a build + PostgreSQL |
| `npm run db:deploy` | Apply committed migrations |
| `npm run db:seed` | Create/update the optional local admin |

## Environment

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `AUTH_SECRET` | yes | 32+ random characters; keys cookie signatures, hashes and TOTP encryption |
| `APP_URL` | yes | Canonical origin, e.g. `https://accounts.example.com` |
| `EMAIL_TRANSPORT` | yes | `console` (local/test) or `resend` |
| `RESEND_API_KEY` | with Resend | Server-side API key |
| `EMAIL_FROM` | yes | Verified sender for Resend |
| `DEV_MAILBOX_ENABLED` | no | `true` only with the console transport; never in production |
| `ADMIN_EMAILS` | no | Comma-separated; applied when the account is first created |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | no | Enables GitHub OAuth; callback `${APP_URL}/api/auth/github/callback` |
| `RP_ID` / `RP_ORIGIN` | no | WebAuthn overrides; default to `APP_URL` |
| `RATE_LIMIT_FACTOR` | no | Multiplies auth limits; keep at `1` outside automated tests |

Generate a secret with `openssl rand -base64 48`. Never commit `.env`.

## Security decisions

Threat model in one sentence: protect accounts against credential stuffing,
phishing, stolen session cookies and database leaks, without collecting data we
do not need.

- **Password hashing** — Argon2id at 19 MiB / 2 passes / 1 lane, with a real
  dummy hash on unknown emails so a failed login takes similar time either way.
- **Session tokens** — 32 random bytes, only the SHA-256 hash is stored. Cookie
  is `HttpOnly`, `SameSite=Lax`, `Secure` whenever `APP_URL` is HTTPS, and
  expires after 30 days. Changing a password revokes all other sessions.
- **One-time codes** — OTPs are HMAC-SHA256 with a derived server key, not
  plain SHA-256. Recovery codes are high-entropy (64-bit), HMAC-hashed and
  consumed atomically.
- **TOTP secrets** — encrypted with AES-256-GCM under a key derived from
  `AUTH_SECRET` using HKDF. The plaintext secret never leaves the server except
  once during setup (QR/manual key).
- **WebAuthn** — challenges are random, signed into a five-minute HttpOnly
  cookie and consumed once. User verification is required; credential counters
  are updated after each use.
- **CSRF** — session cookies are SameSite=Lax and every cookie-authenticated
  mutation rejects a mismatched `Origin`. Requests with no `Origin` (server to
  server) are allowed.
- **Rate limiting** — per-IP and per-identity fixed windows stored in Postgres,
  so the limit holds across app instances. `X-Forwarded-For` is trusted; put a
  proxy you control in front of the app.
- **Headers** — CSP (no third-party origins; inline scripts/styles are allowed
  because Next.js injects hydration and styling), `frame-ancestors 'none'`,
  `X-Content-Type-Options`, strict referrer policy, HSTS and a restrictive
  permissions policy. No `X-Powered-By`.
- **OAuth** — GitHub state is random, signed and bound to a short-lived cookie;
  only verified GitHub emails are accepted; the state is checked in constant
  time.
- **Admin** — role stored on the user, assigned only at account creation from
  `ADMIN_EMAILS` (or by the seed script); every admin action is audited.

### Privacy and data retention

The minimum viable account is an email address. A display name and password are
optional. We never ask for a phone number, address or birth date.

| Data | Storage | Retention |
| --- | --- | --- |
| Email | plaintext, required for sign-in | until account deletion |
| Display name | optional, plaintext | until account deletion |
| Password | Argon2id hash | until changed/deleted |
| OTP | HMAC hash, pending password hash | 10 minutes; expired rows pruned |
| Session | token SHA-256 hash, coarse device label, keyed IP hash | 30 days / until revoked |
| TOTP secret | AES-256-GCM ciphertext | until 2FA disabled/deleted |
| Recovery codes | HMAC hashes | until used/disabled/deleted |
| Audit event | event name, keyed IP hash, device label, keyed subject hash | retained after deletion, without the account |
| Dev mail | console transport only | purged when the account is deleted |

Deleting an account removes the user row and cascades sessions, passkeys,
recovery codes and the GitHub link. Pending OTPs and dev mail for that address
are deleted explicitly. Audit rows keep only a keyed subject hash, which cannot
be reversed without `AUTH_SECRET`.

No analytics, advertising pixels, external fonts, CDNs or third-party scripts
are loaded. The UI is server-rendered with a system font stack.

## Testing and CI

GitHub Actions runs three jobs on every push and pull request:

1. **checks** — `npm ci`, lint, `tsc --noEmit`, Vitest (40 tests) and a
   production Next.js build.
2. **e2e** — PostgreSQL 16 service, `prisma migrate deploy`, production build,
   Playwright/Chromium. Covers OTP signup, password login, wrong-password
   handling, OTP login, TOTP enable/challenge/recovery-code consumption, session
   revoke, admin suspend/restore/revoke and account deletion. Screenshots are
   uploaded as an artifact.
3. **docker** — builds the production image and validates `docker-compose.yml`.

Locally, only static checks and the unit suite are expected:

```bash
npm run lint && npm run typecheck && npm test
```

The E2E suite runs against a built app and a disposable database. In CI it uses
`RATE_LIMIT_FACTOR=25` and the console email transport with the dev mailbox;
production limits are the defaults in `src/lib/rate-limit-core.ts`.

## Project structure

```text
src/
  app/
    api/                     JSON auth, account and admin routes
    dashboard/               authenticated overview + security settings
    admin/                   role-gated operator panel
    dev/mailbox/             console-transport outbox (dev only)
    login/, signup/, verify/ auth screens
  components/                UI and client forms
  lib/
    auth: session.ts, webauthn.ts, github.ts, second-factor.ts
    security: crypto.ts, password.ts, otp.ts, totp.ts, rate-limit*
    data: db.ts, audit.ts, validators.ts
prisma/
  schema.prisma              data model
  migrations/                committed SQL migrations
  seed.mjs                   optional local admin seed
tests/
  unit/                      Vitest security-primitive tests
  e2e/                       Playwright flows + screenshot capture
```

## Deliberately out of scope

- Public deployment, TLS termination and infrastructure as code.
- Production email deliverability (SPF/DKIM/DMARC, bounce handling) beyond the
  Resend API call.
- Email address changes, phone/SMS, social providers other than GitHub.
- Organizations, teams, invitations, roles beyond `USER`/`ADMIN`.
- Billing, plans or entitlements.
- Distributed rate limiting outside PostgreSQL, and a scheduled cleanup job.
- Passkey automation in CI (the routes and UI are implemented; interactive
  WebAuthn needs a real authenticator or a virtual-authenticator harness).
- A formal penetration test or compliance certification. Treat this as a
  strong starting point, not a certified product.

## License

MIT © 2026 OneZion Studio. See [LICENSE](LICENSE).
