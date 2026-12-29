// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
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
