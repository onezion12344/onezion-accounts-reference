import { expect, test } from "@playwright/test";
import {
  loginOrSignup,
  loginWithPassword,
  signup,
  uniqueEmail,
} from "./helpers";

test.describe("sessions and admin @admin", () => {
  test("revokes another device session", async ({ browser }) => {
    const email = uniqueEmail("sessions");
    const first = await browser.newContext();
    const second = await browser.newContext();
    const pageA = await first.newPage();
    const pageB = await second.newPage();

    await signup(pageA, { email });

    await loginWithPassword(pageB, email);
    await expect(pageB).toHaveURL(/\/dashboard/);

    await pageA.goto("/dashboard/security");
    await expect(pageA.getByText("This device")).toBeVisible();
    await pageA.getByRole("button", { name: "Revoke others" }).click();
    await expect(pageA.locator(".form-success")).toContainText("revoked");

    await pageB.goto("/dashboard");
    await expect(pageB).toHaveURL(/\/login/);

    await first.close();
    await second.close();
  });

  test("admin sees users, suspends and restores one, and revokes a session", async ({
    browser,
  }) => {
    const adminEmail = "admin2@example.com";
    const admin = await browser.newContext();
    const adminPage = await admin.newPage();
    await loginOrSignup(adminPage, { email: adminEmail, name: "Admin Two" });

    const victimEmail = uniqueEmail("admin-target");
    const victim = await browser.newContext();
    const victimPage = await victim.newPage();
    await signup(victimPage, { email: victimEmail, name: "Victim User" });

    await adminPage.goto("/admin");
    await expect(
      adminPage.getByRole("heading", { name: "Admin", exact: true }),
    ).toBeVisible();
    await expect(adminPage.getByText(victimEmail).first()).toBeVisible();

    const victimRow = adminPage
      .getByTestId("admin-users")
      .getByRole("row", {
        name: new RegExp(victimEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
      });
    await victimRow.getByRole("button", { name: "Suspend" }).click();
    await expect(victimRow.getByText("Suspended")).toBeVisible();

    await victimPage.goto("/dashboard");
    await expect(victimPage).toHaveURL(/\/login/);

    const suspendedRow = adminPage
      .getByTestId("admin-users")
      .getByRole("row", {
        name: new RegExp(victimEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
      });
    await suspendedRow.getByRole("button", { name: "Restore" }).click();
    await expect(suspendedRow.getByText("Active")).toBeVisible();

    await loginWithPassword(victimPage, victimEmail);
    await expect(victimPage).toHaveURL(/\/dashboard/);

    // The admin can revoke the victim's live session from the session table.
    await adminPage.goto("/admin");
    const sessionRow = adminPage
      .getByTestId("admin-sessions")
      .getByRole("row", {
        name: new RegExp(victimEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
      });
    await sessionRow.getByRole("button", { name: "Revoke" }).click();
    await expect(sessionRow).toHaveCount(0);

    await victimPage.goto("/dashboard");
    await expect(victimPage).toHaveURL(/\/login/);

    await admin.close();
    await victim.close();
  });
});
