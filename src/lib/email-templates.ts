export type EmailMessage = {
  subject: string;
  text: string;
  html: string;
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildOtpEmail(code: string, ttlMinutes = 10): EmailMessage {
  const safeCode = escapeHtml(code);
  const subject = "Your OneZion Accounts sign-in code";

  return {
    subject,
    text: [
      "Your OneZion Accounts sign-in code",
      "",
      code,
      "",
      `This code expires in ${ttlMinutes} minutes.`,
      "If you did not request it, you can ignore this email.",
    ].join("\n"),
    html: `<!doctype html>
<html>
  <body style="margin:0;padding:32px;background:#f4f6f4;font-family:ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#13201a;">
    <div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #dde5df;border-radius:16px;padding:32px;">
      <p style="margin:0 0 8px;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#5b6b62;">OneZion Accounts</p>
      <h1 style="margin:0 0 16px;font-size:22px;line-height:1.25;">Your sign-in code</h1>
      <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#405148;">Enter this code to finish signing in. It expires in ${ttlMinutes} minutes.</p>
      <p style="margin:0 0 24px;font-size:32px;line-height:1;letter-spacing:.28em;font-weight:700;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">${safeCode}</p>
      <p style="margin:0;font-size:13px;line-height:1.6;color:#6b7a71;">If you did not request this code, you can ignore this email. No one can sign in without it.</p>
    </div>
  </body>
</html>`,
  };
}
