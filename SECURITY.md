# Security policy

## Reporting a vulnerability

Please do not open a public issue for a security problem. Email the maintainer
at the address on the GitHub profile of
[@onezion12344](https://github.com/onezion12344) with a description and, if
possible, a minimal reproduction. You can expect an acknowledgement within a
few business days.

This is a reference implementation and a portfolio project, so there is no bug
bounty and no formal SLA. Reports are still welcome and will be credited if you
want.

## Supported versions

Only the `main` branch is supported. There are no maintained release branches.

## Scope

In scope: authentication and session logic, WebAuthn/TOTP/OTP handling, access
control, injection, CSRF, data exposure in the reference application.

Out of scope: findings that require a compromised host or browser, denial of
service against a demo instance, and missing features listed as out of scope in
the README (for example deployment hardening or email deliverability).

## Design notes for reviewers

- Passwords use Argon2id with a dummy verification on unknown accounts.
- Session, OTP and recovery tokens are stored hashed; TOTP secrets are
  encrypted with AES-256-GCM.
- All mutations are same-origin checked and rate limited in PostgreSQL.
- Audit events keep a keyed subject hash rather than an email after deletion.
- `AUTH_SECRET` must be at least 32 random characters and must be rotated only
  with a plan for invalidating sessions and re-enrolling TOTP.
