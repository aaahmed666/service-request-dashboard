import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useLedger } from "@/components/app-providers";
import { api } from "@/lib/api";
import { isStale } from "@/lib/format";
import { keys } from "@/lib/query-keys";
import { SECOND_MS } from "@/shared/constants";
import type { Provider } from "@/shared/contracts";

export interface ProviderView extends Provider {
  ageMs: number;
  stale: boolean;
}

/** Adds the age of each location, using the server's clock, and refreshes it as time passes. */
export function useProviders() {
  const ledger = useLedger();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), SECOND_MS);
    return () => clearInterval(timer);
  }, []);

  const query = useQuery({
    queryKey: keys.providers,
    queryFn: async () => {
      const { items, serverTime } = await api.providers();
      return { items: items.map((item) => ledger.reconcile(item)), serverTime, clockOffset: Date.parse(serverTime) - Date.now() };
    },
  });

  const { items = [], clockOffset = 0 } = query.data ?? {};
  const providers = items.map((provider): ProviderView => {
    const ageMs = Math.max(0, now + clockOffset - Date.parse(provider.updatedAt));
    return { ...provider, ageMs, stale: isStale(ageMs) };
  });
  return { ...query, providers };
}
