import { QueryClient } from "@tanstack/react-query";
import { expect, it } from "vitest";
import { applyEvent, findInLists } from "@/lib/cache";
import { EntityLedger } from "@/lib/entity-ledger";
import { keys } from "@/lib/query-keys";
import { listQuerySchema, type LiveEvent, type RequestPage, type ServiceRequest } from "@/shared/contracts";

const at = "2027-01-04T09:00:00.000Z";
const request: ServiceRequest = {
  id: "REQ-1", customer: "Mona Hassan", status: "pending", provider: null, pickup: { lat: 30, lng: 31 },
  destination: { lat: 30, lng: 31 }, createdAt: at, updatedAt: at, version: 1,
};
const page: RequestPage = {
  items: [request], page: 1, pageSize: 10, pageCount: 1, total: 1, counts: { pending: 1, accepted: 0, completed: 0, cancelled: 0 },
};
const event = (version: number, status: ServiceRequest["status"]): LiveEvent => ({
  id: `event-${version}`, entityId: "REQ-1", version, at, type: "request.updated", entity: { ...request, status, version },
});

it("puts a live change in the list, and leaves it there when an older event follows", () => {
  const client = new QueryClient();
  const ledger = new EntityLedger();
  client.setQueryData(keys.requestPage(listQuerySchema.parse({})), page);
  expect(applyEvent(client, ledger, event(3, "completed"))).toBe(true);
  expect(applyEvent(client, ledger, event(2, "accepted"))).toBe(false);
  expect(findInLists(client, "REQ-1")?.status).toBe("completed");
  expect(findInLists(client, "REQ-2")).toBeUndefined();
});
