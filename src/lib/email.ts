import "server-only";
import { prisma } from "./db";
import { buildOtpEmail } from "./email-templates";
import { devMailboxEnabled, getEnv } from "./env";

/**
 * Sends a sign-in code. The console transport is for local development and
 * tests: it never talks to the network and can write to the dev mailbox.
 * Production uses Resend with RESEND_API_KEY.
 */
export async function sendOtpEmail(to: string, code: string): Promise<void> {
  const env = getEnv();
  const message = buildOtpEmail(code);

  if (env.EMAIL_TRANSPORT === "console") {
    console.info(
      `[email:console] to=${to} subject="${message.subject}" code=${code}`,
    );
    if (devMailboxEnabled()) {
      await prisma.devMail.create({
        data: {
          to,
          subject: message.subject,
          body: message.text,
        },
      });
    }
    return;
  }

  if (!env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY is required for the resend transport.");
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error(
      `[email] Resend request failed with ${response.status}: ${detail.slice(0, 200)}`,
    );
    throw new Error("Email delivery failed.");
  }
}
