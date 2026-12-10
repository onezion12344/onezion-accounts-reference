import { authenticator } from "otplib";
import { expect, test } from "@playwright/test";
import {
  loginWithPassword,
  signup,
  signOut,
  uniqueEmail,
} from "./helpers";

test.describe("TOTP two-factor authentication @mfa", () => {
  test("enables TOTP, requires it at sign-in and consumes recovery codes once", async ({
    page,
  }) => {
    const email = uniqueEmail("mfa");
    await signup(page, { email, name: "MFA Test" });

    await page.goto("/dashboard/security");
    await page.getByRole("button", { name: "Set up two-factor" }).click();

    const secret = (await page.locator(".secret-box code").textContent())?.trim();
    expect(secret).toBeTruthy();
    if (!secret) throw new Error("Missing TOTP secret");

    await page
      .getByLabel("Verification code")
      .fill(authenticator.generate(secret));
    await page.getByRole("button", { name: "Enable two-factor" }).click();

    const recoveryCodes = await page
      .locator(".recovery-code")
      .allTextContents();
    expect(recoveryCodes).toHaveLength(10);
    const recoveryCode = recoveryCodes[0]!.trim();
    await page.getByRole("button", { name: "Done" }).click();

    await signOut(page);

    // Password login now stops at the second factor.
    await loginWithPassword(page, email);
    await expect(page).toHaveURL(/\/login\/mfa/);
    await page
      .getByLabel("Two-factor or recovery code")
      .fill(authenticator.generate(secret));
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // A recovery code also works.
    await signOut(page);
    await loginWithPassword(page, email);
    await expect(page).toHaveURL(/\/login\/mfa/);
    await page.getByLabel("Two-factor or recovery code").fill(recoveryCode);
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // ...but only once.
    await signOut(page);
    await loginWithPassword(page, email);
    await page.getByLabel("Two-factor or recovery code").fill(recoveryCode);
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.locator(".form-error")).toBeVisible();

    // The authenticator still gets in.
    await page
      .getByLabel("Two-factor or recovery code")
      .fill(authenticator.generate(secret));
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // Clean up the second factor so the account returns to a known state.
    await page.goto("/dashboard/security");
    await page
      .getByLabel("Authenticator or recovery code")
      .fill(authenticator.generate(secret));
    await page.getByRole("button", { name: "Disable two-factor" }).click();
    await expect(page.getByText("Two-factor authentication is off.")).toBeVisible();
  });
});
