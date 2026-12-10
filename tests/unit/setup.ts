process.env.DATABASE_URL =
  "postgresql://accounts:accounts@localhost:5432/accounts_test?schema=public";
process.env.AUTH_SECRET =
  "test-only-secret-that-is-longer-than-thirty-two-characters";
process.env.APP_URL = "http://localhost:3000";
process.env.EMAIL_TRANSPORT = "console";
process.env.EMAIL_FROM = "OneZion Accounts <accounts@example.com>";
process.env.ADMIN_EMAILS = "admin@example.com";
process.env.DEV_MAILBOX_ENABLED = "true";
process.env.GITHUB_CLIENT_ID = "test-github-client-id";
process.env.GITHUB_CLIENT_SECRET = "test-github-client-secret";
process.env.RATE_LIMIT_FACTOR = "1";
