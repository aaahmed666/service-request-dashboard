import type { QueryClient } from "@tanstack/react-query";
import type { LiveEvent, Provider, ProviderList, RequestPage, ServiceRequest } from "@/shared/contracts";
import type { EntityLedger } from "./entity-ledger";
import { keys } from "./query-keys";

const replace = <T extends { id: string }>(items: T[], next: T) => items.map((item) => (item.id === next.id ? next : item));

export function showRequest(client: QueryClient, request: ServiceRequest): void {
  // Only fill a detail page that is open or was opened before.
  client.setQueryData<ServiceRequest>(keys.request(request.id), (old) => old && request);
  client.setQueriesData<RequestPage>({ queryKey: keys.requests }, (old) => old && { ...old, items: replace(old.items, request) });
}

export function findInLists(client: QueryClient, id: string): ServiceRequest | undefined {
  const pages = client.getQueriesData<RequestPage>({ queryKey: keys.requests });
  return pages.flatMap(([, page]) => page?.items ?? []).find((request) => request.id === id);
}

function showProvider(client: QueryClient, provider: Provider): void {
  client.setQueryData<ProviderList>(keys.providers, (old) => old && { ...old, items: replace(old.items, provider) });
}

/**
 * Puts a live event on screen. Returns true when the request lists must be loaded again, because a
 * new status can change the counts, the filter result and the order.
 */
export function applyEvent(client: QueryClient, ledger: EntityLedger, event: LiveEvent): boolean {
  if (!ledger.accept(event.entity)) return false;
  if (event.type === "provider.updated") {
    showProvider(client, event.entity);
    return false;
  }
  showRequest(client, event.entity);
  return true;
}
