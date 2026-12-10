import { expect, test } from "@playwright/test";
import { loginOrSignup, signup, uniqueEmail } from "./helpers";

/**
 * Captures the screenshots used by the README. Runs first (file order) and
 * writes PNGs to ./screenshots, which CI uploads as an artifact.
 */
test.describe("documentation screenshots @screenshots", () => {
  test("captures the public and signed-in surfaces", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Accounts that are/ }),
    ).toBeVisible();
    await page.screenshot({
      path: "screenshots/01-landing.png",
      fullPage: true,
    });

    await page.goto("/login");
    await expect(
      page.getByRole("heading", { name: "Welcome back" }),
    ).toBeVisible();
    await page.screenshot({
      path: "screenshots/02-login.png",
      fullPage: true,
    });

    const email = uniqueEmail("demo");
    await signup(page, { email, name: "Demo User" });
    await expect(page).toHaveURL(/\/dashboard/);
    await page.waitForTimeout(400);
    await page.screenshot({
      path: "screenshots/03-dashboard.png",
      fullPage: true,
    });

    await page.goto("/dashboard/security");
    await expect(
      page.getByRole("heading", { name: "Security settings" }),
    ).toBeVisible();
    await page.screenshot({
      path: "screenshots/04-security.png",
      fullPage: true,
    });

    // A second admin account makes the operator view meaningful.
    const adminContext = await page.context().browser()?.newContext();
    if (!adminContext) throw new Error("Could not create admin context");
    const adminPage = await adminContext.newPage();
    await loginOrSignup(adminPage, {
      email: "admin@example.com",
      name: "Demo Admin",
    });
    await adminPage.goto("/admin");
    await expect(
      adminPage.getByRole("heading", { name: "Admin", exact: true }),
    ).toBeVisible();
    await adminPage.screenshot({
      path: "screenshots/05-admin.png",
      fullPage: true,
    });
    await adminContext.close();
  });
});
