import { expect, test, type Page, type Route } from "@playwright/test";
import { rows, signIn } from "./helpers";

/** Breaks one thing on purpose, then checks that the page around it still stands. */
const ANSWERS: Record<string, (route: Route) => Promise<void>> = {
  "a lost connection": (route) => route.abort(),
  "a server error": (route) => route.fulfill({ status: 500, contentType: "text/html", body: "<h1>stack trace</h1>" }),
  "an empty object": (route) => route.fulfill({ json: {} }),
  "null": (route) => route.fulfill({ json: null }),
  "wrong types inside": (route) => route.fulfill({ json: { items: [null, { id: 1 }], counts: null, total: "x" } }),
};

function watch(page: Page) {
  const crashes: string[] = [];
  page.on("pageerror", (error) => crashes.push(error.message));
  return crashes;
}

async function expectFrame(page: Page) {
  await expect(page.getByRole("link", { name: "Service requests" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeAttached();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  await expect(page.locator("body")).not.toContainText("stack trace");
}

for (const [name, answer] of Object.entries(ANSWERS)) {
  test(`the dashboard survives ${name} from the API, and recovers`, async ({ page }) => {
    const crashes = watch(page);
    await signIn(page, "viewer");
    await page.route(/\/api\/(requests|providers)(\?|$)/, answer);
    await page.reload();
    await expect(page.getByText("Requests did not load")).toBeVisible();
    await expect(page.getByText("Providers did not load")).toBeVisible();
    await expectFrame(page);

    await page.unroute(/\/api\/(requests|providers)(\?|$)/);
    await page.getByRole("alert").filter({ hasText: "Requests did not load" }).getByRole("button", { name: "Try again" }).click();
    await expect(rows(page).first()).toBeVisible();
    expect(crashes).toEqual([]);
  });
}

test("nonsense on the live stream is ignored", async ({ page }) => {
  const crashes = watch(page);
  await signIn(page, "viewer");
  await page.route("**/api/events", (route) => route.fulfill({
    contentType: "text/event-stream",
    body: "event: ready\ndata: {}\n\nevent: change\ndata: not json\n\nevent: change\ndata: {\"type\":\"x\"}\n\n",
  }));
  await page.reload();
  await expect(rows(page).first()).toBeVisible();
  await expectFrame(page);
  expect(crashes).toEqual([]);
});

test("when the map's own code cannot load, only the map says so", async ({ page }) => {
  await signIn(page, "viewer");
  await page.route(/\/_next\/static\/.*\.js/, async (route) => {
    const response = await route.fetch();
    if ((await response.text()).includes("cooperativeGestures")) await route.abort();
    else await route.fulfill({ response });
  });
  await page.reload();
  // The page reloads itself once, in case a release replaced the file, and then says what is wrong.
  await expect(page.getByText("The map stopped working")).toBeVisible({ timeout: 15_000 });
  await expect(rows(page).first()).toBeVisible();
  await expect(page.getByRole("list", { name: "Provider list" }).getByRole("listitem")).toHaveCount(8);
  await expectFrame(page);
});

for (const query of ["?page=-5", "?page=abc&sort=password&order=up", "?page=99999", "?status=%3Cscript%3E", `?search=${"x".repeat(500)}`, "?search=%F0%9F%9A%9A"]) {
  test(`a strange address still opens the dashboard: ${query.slice(0, 40)}`, async ({ page }) => {
    const crashes = watch(page);
    await signIn(page, "viewer");
    await page.goto(`/${query}`);
    await expect(rows(page).first().or(page.getByText("No requests match these filters"))).toBeVisible();
    await expectFrame(page);
    expect(crashes).toEqual([]);
  });
}

for (const id of ["%25", "..%2F..%2Fetc", "%3Cimg%20src%3Dx%3E", "a".repeat(300)]) {
  test(`a strange request ID is only "not found": ${id.slice(0, 20)}`, async ({ page }) => {
    await signIn(page, "viewer");
    await page.goto(`/requests/${id}`);
    await expect(page.getByText(/There is no request/)).toBeVisible();
    await expect(page.getByRole("link", { name: "Back to dashboard" })).toBeVisible();
  });
}
