export const AUDIT_LABELS: Record<string, string> = {
  signup_started: "Signup started",
  signup: "Account created",
  login_success: "Signed in",
  login_failed: "Failed sign-in",
  otp_failed: "Incorrect email code",
  mfa_challenge: "Two-factor challenge issued",
  mfa_failed: "Incorrect two-factor code",
  logout: "Signed out",
  password_changed: "password changed",
  totp_setup_started: "Two-factor setup started",
  totp_enabled: "Two-factor enabled",
  totp_disabled: "Two-factor disabled",
  passkey_added: "Passkey added",
  passkey_removed: "Passkey removed",
  session_revoked: "Session revoked",
  sessions_revoked: "Other sessions revoked",
  account_deleted: "Account deleted",
  admin_user_suspended: "User suspended",
  admin_user_restored: "User restored",
  admin_session_revoked: "Session revoked by admin",
};

export function auditLabel(event: string): string {
  return AUDIT_LABELS[event] ?? event.replaceAll("_", " ");
}
