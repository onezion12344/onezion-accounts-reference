import { describe, expect, it } from "vitest";
import { buildOtpEmail } from "@/lib/email-templates";

describe("OTP email template", () => {
  it("includes the code in both text and HTML", () => {
    const message = buildOtpEmail("483920");
    expect(message.subject).toContain("code");
    expect(message.text).toContain("483920");
    expect(message.text).toContain("10 minutes");
    expect(message.html).toContain("483920");
    expect(message.html).toContain("<!doctype html>");
  });

  it("does not interpolate untrusted markup", () => {
    const message = buildOtpEmail("<script>alert(1)</script>");
    expect(message.html).not.toContain("<script>alert(1)</script>");
    expect(message.html).toContain("&lt;script&gt;");
  });
});
