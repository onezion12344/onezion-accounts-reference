import "server-only";
import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  AUTH_SECRET: z
    .string()
    .min(32, "AUTH_SECRET must be at least 32 characters long"),
  APP_URL: z.string().url().default("http://localhost:3000"),
  EMAIL_TRANSPORT: z.enum(["console", "resend"]).default("console"),
  EMAIL_FROM: z
    .string()
    .min(3)
    .default("OneZion Accounts <accounts@example.com>"),
  RESEND_API_KEY: z.string().min(1).optional(),
  GITHUB_CLIENT_ID: z.string().min(1).optional(),
  GITHUB_CLIENT_SECRET: z.string().min(1).optional(),
  ADMIN_EMAILS: z.string().default(""),
  DEV_MAILBOX_ENABLED: z.string().optional(),
  RP_ID: z.string().min(1).optional(),
  RP_ORIGIN: z.string().url().optional(),
  RATE_LIMIT_FACTOR: z.coerce.number().positive().default(1),
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | null = null;

export function getEnv(): Env {
  if (cached) return cached;

  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  cached = parsed.data;
  return cached;
}

export function appUrl(): string {
  return new URL(getEnv().APP_URL).origin;
}

export function secureCookies(): boolean {
  return new URL(getEnv().APP_URL).protocol === "https:";
}

export function adminEmails(): string[] {
  return getEnv()
    .ADMIN_EMAILS.split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string): boolean {
  return adminEmails().includes(email.trim().toLowerCase());
}

export function githubEnabled(): boolean {
  const env = getEnv();
  return Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET);
}

export function devMailboxEnabled(): boolean {
  const env = getEnv();
  return env.EMAIL_TRANSPORT === "console" && env.DEV_MAILBOX_ENABLED === "true";
}

export function rpID(): string {
  return getEnv().RP_ID ?? new URL(getEnv().APP_URL).hostname;
}

export function rpOrigin(): string {
  return getEnv().RP_ORIGIN ?? new URL(getEnv().APP_URL).origin;
}

export function rateLimitFactor(): number {
  return getEnv().RATE_LIMIT_FACTOR;
}
