import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLedger } from "@/components/app-providers";
import { api, isRefusal } from "@/lib/api";
import { findInLists, showRequest } from "@/lib/cache";
import { keys } from "@/lib/query-keys";
import type { ListQuery } from "@/shared/contracts";

export function useRequests(query: ListQuery) {
  const ledger = useLedger();
  return useQuery({
    queryKey: keys.requestPage(query),
    queryFn: async () => {
      const page = await api.requests(query);
      return { ...page, items: page.items.map((item) => ledger.reconcile(item)) };
    },
    placeholderData: keepPreviousData,
  });
}

export function useRequest(id: string) {
  const ledger = useLedger();
  const client = useQueryClient();
  return useQuery({
    queryKey: keys.request(id),
    queryFn: async () => ledger.reconcile(await api.request(id)),
    // Opened from the list, a request appears at once with what the list knows, while the API answers.
    placeholderData: () => findInLists(client, id),
  });
}

export function useCancelRequest(id: string) {
  const client = useQueryClient();
  const ledger = useLedger();
  return useMutation({
    mutationFn: () => api.cancel(id),
    onSuccess: (request) => {
      showRequest(client, ledger.reconcile(request));
      void client.invalidateQueries({ queryKey: keys.requests });
    },
    onError: (error) => {
      // Someone else changed it first, so what is on screen is out of date.
      if (isRefusal(error, "wrong_status")) void client.invalidateQueries({ queryKey: keys.request(id) });
    },
  });
}
