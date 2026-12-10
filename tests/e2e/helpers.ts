import { expect, type Page } from "@playwright/test";

export function uniqueEmail(prefix: string): string {
  const stamp = `${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
  return `${prefix}+${stamp}@example.com`;
}

export const TEST_PASSWORD = "correct-horse-battery-staple";

export async function latestCode(page: Page, email: string): Promise<string> {
  await page.goto(`/dev/mailbox?to=${encodeURIComponent(email)}`);
  const code = page.getByTestId("dev-mail-code").first();
  await expect(code).toBeVisible();
  const value = (await code.textContent())?.trim() ?? "";
  expect(value).toMatch(/^\d{6}$/);
  return value;
}

export async function signup(
  page: Page,
  options: { email: string; name?: string },
): Promise<void> {
  await page.goto("/signup");
  if (options.name) {
    await page.getByLabel("Name (optional)").fill(options.name);
  }
  await page.getByLabel("Email", { exact: true }).fill(options.email);
  await page
    .getByLabel("Password", { exact: true })
    .fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL(/\/verify\?/);
  const code = await latestCode(page, options.email);
  await page.getByLabel("6-digit code").fill(code);
  await page.getByRole("button", { name: "Verify and continue" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

export async function loginWithPassword(
  page: Page,
  email: string,
  password = TEST_PASSWORD,
): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page
    .getByRole("button", { name: "Sign in", exact: true })
    .click();
}

export async function signOut(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/$/);
}

export async function requestEmailCode(page: Page, email: string): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByRole("button", { name: "Email me a sign-in code" }).click();
  await expect(page).toHaveURL(/\/verify\?/);
}
