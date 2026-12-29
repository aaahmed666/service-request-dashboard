import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { SESSION_COOKIE } from "../src/shared/session-cookie-name";
import { connection, rows, signIn, statusOf } from "./helpers";

// Each test that cancels uses its own pending request, because all tests share one server.

test("an admin signs in, opens a request and cancels it", async ({ page }) => {
  await signIn(page, "admin");
  await page.getByLabel("Search requests").fill("REQ-1042");
  await expect(rows(page)).toHaveCount(1);
  await page.getByRole("link", { name: "REQ-1042" }).click();
  await expect(statusOf(page)).toHaveText("Pending");

  await page.getByRole("button", { name: "Cancel request" }).click();
  await page.getByRole("button", { name: "Keep request" }).click();
  await expect(statusOf(page)).toHaveText("Pending");

  // Hold the answer back to see that a second click is impossible.
  let calls = 0;
  let release = () => {};
  const held = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/cancel", async (route) => {
    calls += 1;
    await held;
    await route.continue();
  });
  await page.getByRole("button", { name: "Cancel request" }).click();
  await page.getByRole("button", { name: "Yes, cancel it" }).click();
  await expect(page.getByRole("button", { name: "Cancelling…" })).toBeDisabled();
  release();
  await expect(statusOf(page)).toHaveText("Cancelled");
  await expect(page.getByText("Request cancelled.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel request" })).toHaveCount(0);
  expect(calls).toBe(1);
});

test("a failed cancellation is explained and can be tried again", async ({ page }) => {
  await signIn(page, "admin");
  await page.goto("/requests/REQ-1041");
  await page.route("**/cancel", (route) => route.abort(), { times: 1 });
  await page.getByRole("button", { name: "Cancel request" }).click();
  await page.getByRole("button", { name: "Yes, cancel it" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Could not reach the server" })).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(statusOf(page)).toHaveText("Cancelled");
});

test("a viewer sees no cancel button, and the API refuses a direct call", async ({ page }) => {
  await signIn(page, "viewer");
  await page.goto("/requests/REQ-1040");
  await expect(page.getByText("Only an Operations Admin can cancel this request.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel request" })).toHaveCount(0);
  const status = await page.evaluate(async () => {
    const { csrfToken } = await (await fetch("/api/auth/me")).json();
    return (await fetch("/api/requests/REQ-1040/cancel", { method: "POST", headers: { "X-CSRF-Token": csrfToken } })).status;
  });
  expect(status).toBe(403);
  await page.reload();
  await expect(statusOf(page)).toHaveText("Pending");
});

test("a viewer sees an admin's cancellation without reloading", async ({ browser }) => {
  const [admin, viewer] = await Promise.all([browser.newPage(), browser.newPage()]);
  await Promise.all([signIn(admin, "admin"), signIn(viewer, "viewer")]);
  await viewer.goto("/requests/REQ-1039");
  await expect(connection(viewer)).toHaveText("Live");
  await admin.goto("/requests/REQ-1039");
  await admin.getByRole("button", { name: "Cancel request" }).click();
  await admin.getByRole("button", { name: "Yes, cancel it" }).click();
  await expect(statusOf(viewer)).toHaveText("Cancelled");
});

test("a change missed while disconnected appears after reconnecting", async ({ browser }) => {
  const [admin, viewer] = await Promise.all([browser.newPage(), browser.newPage()]);
  await Promise.all([signIn(admin, "admin"), signIn(viewer, "viewer")]);
  await viewer.route("**/api/events", (route) => route.abort());
  await viewer.goto("/requests/REQ-1038");
  await expect(connection(viewer)).toHaveText("Reconnecting");
  await expect(statusOf(viewer)).toHaveText("Pending");

  await admin.goto("/requests/REQ-1038");
  await admin.getByRole("button", { name: "Cancel request" }).click();
  await admin.getByRole("button", { name: "Yes, cancel it" }).click();
  await expect(statusOf(admin)).toHaveText("Cancelled");
  await expect(statusOf(viewer)).toHaveText("Pending");

  await viewer.unroute("**/api/events");
  await expect(connection(viewer)).toHaveText("Live", { timeout: 20_000 });
  await expect(statusOf(viewer)).toHaveText("Cancelled");
});

test("the list filters, sorts and pages, and the view survives a reload", async ({ page }) => {
  await signIn(page, "viewer");
  await page.getByRole("combobox", { name: "Status" }).selectOption("completed");
  await expect(page).toHaveURL(/status=completed/);
  await page.getByRole("button", { name: "Customer" }).click();
  await expect(page).toHaveURL(/sort=customer/);
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("Page 2 of 2")).toBeVisible();
  const before = await rows(page).allInnerTexts();
  await page.reload();
  await expect(page.getByText("Page 2 of 2")).toBeVisible();
  expect(await rows(page).allInnerTexts()).toEqual(before);
});

test("the CSV export contains every match, not only the page on screen", async ({ page }) => {
  await signIn(page, "viewer");
  await page.getByRole("combobox", { name: "Status" }).selectOption("completed");
  await expect(page).toHaveURL(/status=completed/);
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Export CSV" }).click()]);
  const total = Number(await page.getByTestId("count-completed").innerText());
  const { readFile } = await import("node:fs/promises");
  expect((await readFile(await download.path(), "utf8")).split("\r\n")).toHaveLength(total + 1);
});

test("providers move on their own, and a silent one is marked stale", async ({ page }) => {
  await signIn(page, "viewer");
  const provider = page.getByRole("list", { name: "Provider list" }).getByRole("listitem").filter({ hasText: "Swift Couriers" });
  const first = await provider.innerText();
  await expect(provider).not.toHaveText(first);
  await expect(page.getByRole("listitem").filter({ hasText: "Pyramid Freight" })).toContainText("Stale");
});

test("an expired session returns to sign-in with a reason, and pages need a session", async ({ page, context }) => {
  await signIn(page, "admin");
  // The browser still has a cookie, but the server no longer knows it.
  await context.addCookies([{ name: SESSION_COOKIE, value: "expired", url: page.url() }]);
  await page.reload();
  await expect(page.getByText("Your session ended.")).toBeVisible();
  await context.clearCookies();
  await page.goto("/requests/REQ-1001");
  await expect(page).toHaveURL(/\/login$/);
});

test("signing out ends the session on the server", async ({ page, context }) => {
  await signIn(page, "admin");
  const cookies = await context.cookies();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await context.addCookies(cookies);
  expect((await page.request.get("/api/auth/me")).status()).toBe(401);
});

test("every position stays readable when the map cannot load", async ({ page }) => {
  await signIn(page, "viewer");
  await expect(page.getByText("The map could not load.")).toBeVisible();
  await expect(page.getByRole("list", { name: "Provider list" }).getByRole("listitem")).toHaveCount(8);
});

test("an unknown request is explained", async ({ page }) => {
  await signIn(page, "viewer");
  await page.goto("/requests/REQ-9999");
  await expect(page.getByText("There is no request REQ-9999")).toBeVisible();
});

for (const width of [360, 1280]) {
  test(`pages are accessible and fit a ${width} px screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const check = async () => {
      expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => [v.id, v.nodes.map((n) => n.html)])).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    };
    await page.goto("/login");
    await check();
    await signIn(page, "admin");
    await expect(rows(page).first()).toBeVisible();
    await check();
    await page.goto("/requests/REQ-1037");
    await page.getByRole("button", { name: "Cancel request" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await check();
  });
}
