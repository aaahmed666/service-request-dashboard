import { expect, type Page } from "@playwright/test";
import { TEST_USERS } from "../src/server/constants";
import { MAP_TILES_ORIGIN } from "../src/shared/constants";
import type { User } from "../src/shared/contracts";

export async function signIn(page: Page, role: User["role"]) {
  // No map tiles: the tests need no internet, and drawing maps without a GPU is slow.
  await page.context().route(`${MAP_TILES_ORIGIN}/**`, (route) => route.abort());
  const { email, password } = TEST_USERS.find((user) => user.role === role)!;
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
}

export const connection = (page: Page) => page.getByRole("status", { name: "Live connection" });
export const statusOf = (page: Page) => page.locator("dl > div").filter({ hasText: /^Status/ }).locator("dd");
export const rows = (page: Page) => page.getByRole("region", { name: "Request list" }).locator("tbody tr");
