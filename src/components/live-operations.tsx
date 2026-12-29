"use client";

import { useMemo } from "react";
import { useProviders, type ProviderView } from "@/hooks/use-providers";
import { formatAge, formatCoordinates, PROVIDER_STATUS } from "@/lib/format";
import { useLedger } from "./app-providers";
import { MapView, type MapPoint } from "./map-view";
import { EmptyState, ErrorState, LoadingState } from "./states";
import { cardClass, StatusLabel } from "./ui";

const toPoint = (provider: ProviderView): MapPoint => ({
  id: provider.id,
  label: provider.name,
  color: PROVIDER_STATUS[provider.status].color,
  location: provider.location,
  faded: provider.stale,
});

export function LiveOperations() {
  const { providers, isPending, error, refetch } = useProviders();
  const { ignoredCount } = useLedger();
  const points = useMemo(() => providers.map(toPoint), [providers]);

  return (
    <section aria-labelledby="live-heading" className={cardClass}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line px-4 py-3">
        <h2 id="live-heading" className="font-semibold">Providers</h2>
        <p className="text-sm text-muted">Late or repeated updates ignored: <span className="tabular-nums">{ignoredCount}</span></p>
      </div>
      {isPending ? (
        <LoadingState label="Loading providers…" className="h-96" />
      ) : error && providers.length === 0 ? (
        <ErrorState title="Providers did not load" message={error.message} onRetry={() => void refetch()} />
      ) : providers.length === 0 ? (
        <EmptyState title="No providers yet" />
      ) : (
        <div className="grid lg:grid-cols-[2fr_1fr]">
          <div className="h-72 lg:h-[26rem]"><MapView points={points} label="Map of provider locations" /></div>
          <ul className="max-h-64 divide-y divide-line overflow-y-auto border-t border-line text-sm lg:max-h-[26rem] lg:border-t-0 lg:border-l" tabIndex={0} aria-label="Provider list">
            {providers.map((provider) => <ProviderRow key={provider.id} provider={provider} />)}
          </ul>
        </div>
      )}
    </section>
  );
}

function ProviderRow({ provider }: { provider: ProviderView }) {
  return (
    <li className="space-y-0.5 px-4 py-2.5">
      <div className="flex justify-between gap-3">
        <span className="font-medium">{provider.name}</span>
        <StatusLabel {...PROVIDER_STATUS[provider.status]} />
      </div>
      <div className="flex justify-between gap-3 text-muted tabular-nums">
        <span>{formatCoordinates(provider.location)}</span>
        <span>{provider.stale ? `Stale, ${formatAge(provider.ageMs)}` : formatAge(provider.ageMs)}</span>
      </div>
    </li>
  );
}
