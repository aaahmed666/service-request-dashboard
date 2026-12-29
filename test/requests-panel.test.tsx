// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AppProviders } from "@/components/app-providers";
import { RequestsPanel } from "@/components/requests-panel";
import type { RequestPage } from "@/shared/contracts";

const navigation = vi.hoisted(() => ({ replace: vi.fn(), search: "" }));
vi.mock("next/navigation", () => {
  const router = { replace: navigation.replace };
  return { useRouter: () => router, usePathname: () => "/", useSearchParams: () => new URLSearchParams(navigation.search) };
});

const page: RequestPage = {
  items: [{
    id: "REQ-1", customer: "Mona Hassan", status: "pending", provider: null, pickup: { lat: 30, lng: 31 }, destination: { lat: 30, lng: 31 },
    createdAt: "2027-01-04T09:00:00.000Z", updatedAt: "2027-01-04T09:00:00.000Z", version: 1,
  }],
  page: 1, pageSize: 10, pageCount: 3, total: 21, counts: { pending: 21, accepted: 0, completed: 0, cancelled: 0 },
};
const fetchMock = vi.fn<typeof fetch>();
const show = () => render(<AppProviders><RequestsPanel>{null}</RequestsPanel></AppProviders>);

beforeEach(() => {
  navigation.search = "";
  navigation.replace.mockReset();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(cleanup);

it("recovers from a failed load with Try again", async () => {
  const refusal = { error: { code: "invalid_request", message: "Check these fields: page." } };
  fetchMock.mockResolvedValueOnce(Response.json(refusal, { status: 400 })).mockResolvedValueOnce(Response.json(page));
  show();
  expect((await screen.findByRole("alert")).textContent).toContain("Check these fields");
  await userEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByRole("link", { name: "REQ-1" })).toBeTruthy();
  expect(screen.queryByRole("alert")).toBeNull();
});

it("asks the API for the page in the URL, and writes the next page to the URL", async () => {
  navigation.search = "status=pending&page=2";
  fetchMock.mockResolvedValue(Response.json({ ...page, page: 2 }));
  show();
  await userEvent.click(await screen.findByRole("button", { name: "Next" }));
  expect(String(fetchMock.mock.calls[0]![0])).toContain("status=pending");
  expect(navigation.replace).toHaveBeenCalledWith("/?status=pending&page=3", { scroll: false });
});

it("explains an empty result and offers to clear the filters", async () => {
  navigation.search = "search=nothing";
  fetchMock.mockResolvedValue(Response.json({ ...page, items: [], total: 0 }));
  show();
  await userEvent.click(await screen.findByRole("button", { name: "Clear filters" }));
  expect(navigation.replace).toHaveBeenCalledWith("/", { scroll: false });
});

it("searches once when typing pauses", async () => {
  fetchMock.mockImplementation(async () => Response.json(page));
  show();
  const box = await screen.findByRole("searchbox", { name: "Search requests" });
  await userEvent.type(box, "mona");
  expect(navigation.replace).not.toHaveBeenCalled();
  await waitFor(() => expect(navigation.replace).toHaveBeenCalled());
  expect(navigation.replace.mock.calls).toEqual([["/?search=mona", { scroll: false }]]);
});

it("filters by status, sorts by a column and by the small-screen list, and clears the search", async () => {
  navigation.search = "search=mona&page=2";
  fetchMock.mockImplementation(async () => Response.json(page));
  show();
  const lastUrl = () => navigation.replace.mock.lastCall?.[0];
  await userEvent.selectOptions(await screen.findByRole("combobox", { name: "Status" }), "accepted");
  expect(lastUrl()).toBe("/?search=mona&status=accepted");
  await userEvent.selectOptions(screen.getByRole("combobox", { name: "Sort by" }), "customer asc");
  expect(lastUrl()).toBe("/?search=mona&sort=customer&order=asc");
  await userEvent.click(await screen.findByRole("button", { name: "Customer" }));
  expect(lastUrl()).toContain("sort=customer");
  await userEvent.click(screen.getByRole("button", { name: "Clear search" }));
  expect(lastUrl()).toBe("/");
  expect(document.activeElement).toBe(screen.getByRole("searchbox"));
});

it("the slash key goes to the search box", async () => {
  fetchMock.mockImplementation(async () => Response.json(page));
  show();
  await userEvent.keyboard("/");
  const box = screen.getByRole<HTMLInputElement>("searchbox");
  expect(document.activeElement).toBe(box);
  expect(box.value).toBe("");
});

it("the search box follows a change that came from outside", async () => {
  navigation.search = "search=mona";
  fetchMock.mockImplementation(async () => Response.json(page));
  const view = show();
  navigation.search = "";
  view.rerender(<AppProviders><RequestsPanel>{null}</RequestsPanel></AppProviders>);
  expect(screen.getByRole<HTMLInputElement>("searchbox").value).toBe("");
});
