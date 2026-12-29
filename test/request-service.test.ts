import { beforeEach, describe, expect, it } from "vitest";
import type { Container } from "@/server/container";
import { toCsv } from "@/server/services/csv";
import { REQUEST_STATUSES } from "@/shared/constants";
import { firstWith, query, startServer, userFor } from "./helpers";

let container: Container;
let events: string[];
beforeEach(async () => ({ container, events } = await startServer()));

describe("request list", () => {
  it("has at least 30 requests and covers every status", () => {
    const { total, counts } = container.requests.list(query());
    expect(total).toBeGreaterThanOrEqual(30);
    for (const status of REQUEST_STATUSES) expect(counts[status]).toBeGreaterThan(0);
  });

  it("returns every request exactly once across the pages, also when the sort values are equal", () => {
    const { pageCount, total } = container.requests.list(query({ sort: "status" }));
    const ids = Array.from({ length: pageCount }, (_, i) =>
      container.requests.list(query({ sort: "status", page: i + 1 })).items.map((r) => r.id)).flat();
    expect(ids).toHaveLength(total);
    expect(new Set(ids).size).toBe(total);
  });

  it("filters by status and by text, and keeps the counts for all requests", () => {
    const page = container.requests.list(query({ status: "accepted", search: "swift" }));
    expect(page.items.map((r) => [r.status, r.provider?.name])).toEqual([["accepted", "Swift Couriers"]]);
    expect(page.counts).toEqual(container.requests.list(query()).counts);
  });

  it("sorts in both directions", () => {
    const ids = (order: "asc" | "desc") => container.requests.list(query({ sort: "id", order, pageSize: 100 })).items.map((r) => r.id);
    expect(ids("asc")).toEqual(ids("desc").reverse());
  });

  it("returns the last page when the page is past the end", () => {
    const page = container.requests.list(query({ page: 999 }));
    expect(page.page).toBe(page.pageCount);
    expect(page.items.length).toBeGreaterThan(0);
  });
});

describe("cancel", () => {
  it("lets an admin cancel a pending request, tells live clients and writes the log", () => {
    const { id, version } = firstWith(container, "pending");
    const seen: string[] = [];
    container.bus.subscribe((event) => seen.push(event.entityId));
    expect(container.requests.cancel(id, userFor("admin"))).toMatchObject({ status: "cancelled", version: version + 1 });
    expect(container.requests.get(id).status).toBe("cancelled");
    expect(seen).toEqual([id]);
    expect(events).toContain("request_cancelled");
  });

  it("refuses a viewer and changes nothing", () => {
    const { id } = firstWith(container, "pending");
    expect(() => container.requests.cancel(id, userFor("viewer"))).toThrow(expect.objectContaining({ code: "forbidden" }));
    expect(container.requests.get(id).status).toBe("pending");
    expect(events).toContain("permission_denied");
  });

  it.each(["accepted", "completed", "cancelled"] as const)("refuses a request that is already %s", (status) => {
    const { id } = firstWith(container, status);
    expect(() => container.requests.cancel(id, userFor("admin"))).toThrow(expect.objectContaining({ code: "wrong_status" }));
  });

  it("refuses the second of two cancellations", () => {
    const { id } = firstWith(container, "pending");
    container.requests.cancel(id, userFor("admin"));
    expect(() => container.requests.cancel(id, userFor("admin"))).toThrow("already cancelled");
  });
});

describe("CSV", () => {
  it("escapes quotes and stops cells from running as formulas", () => {
    const request = { ...firstWith(container, "pending"), customer: '=SUM(1) "x"' };
    expect(toCsv([request]).split("\r\n")[1]).toContain(`"'=SUM(1) ""x"""`);
  });
});
