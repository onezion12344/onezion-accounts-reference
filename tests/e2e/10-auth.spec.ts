import { expect, test } from "@playwright/test";
import {
  latestCode,
  loginWithPassword,
  signup,
  signOut,
  TEST_PASSWORD,
  uniqueEmail,
} from "./helpers";

test.describe("email OTP and password sign-in @auth", () => {
  test("signs up with a password, verifies the email, then signs back in", async ({
    page,
  }) => {
    const email = uniqueEmail("auth");

    await signup(page, { email, name: "Auth Test" });

    await expect(
      page.getByRole("heading", { name: "Hello, Auth Test" }),
    ).toBeVisible();
    await expect(page.locator(".kpi").first()).toContainText("Verified");

    await signOut(page);

    await loginWithPassword(page, email);
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test("rejects a wrong password with a generic message", async ({ page }) => {
    const email = uniqueEmail("wrong-password");
    await signup(page, { email });
    await signOut(page);

    await loginWithPassword(page, email, "not-the-right-password");
    await expect(page.locator(".form-error")).toContainText(
      "Email or password is incorrect",
    );
  });

  test("signs in with a one-time email code", async ({ page }) => {
    const email = uniqueEmail("otp-login");
    await signup(page, { email });
    await signOut(page);

    await page.goto("/login");
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByRole("button", { name: "Email me a sign-in code" }).click();
    await expect(page).toHaveURL(/\/verify\?/);

    const code = await latestCode(page, email);
    await page.getByLabel("6-digit code").fill(code);
    await page.getByRole("button", { name: "Verify and continue" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test("deletes the account and cannot sign in afterwards", async ({ page }) => {
    const email = uniqueEmail("delete");
    await signup(page, { email });

    await page.goto("/dashboard/security");
    await page.getByRole("button", { name: "Delete this account" }).click();
    await page.getByLabel("Type DELETE to confirm").fill("DELETE");
    await page
      .locator("#delete")
      .getByLabel("Current password", { exact: true })
      .fill(TEST_PASSWORD);
    await page
      .getByRole("button", { name: "Permanently delete account" })
      .click();

    await expect(page).toHaveURL(/deleted=1/);

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);

    await loginWithPassword(page, email);
    await expect(page.locator(".form-error")).toContainText(
      "Email or password is incorrect",
    );
  });
});
