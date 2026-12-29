"use client";

import { useMemo, useState } from "react";
import { useProviders, type ProviderView } from "@/hooks/use-providers";
import { PROVIDER_STATUS } from "@/lib/constants";
import { formatCoordinates, formatPositionAge } from "@/lib/format";
import { providerPoint } from "@/lib/map-point";
import { useLedger } from "./app-providers";
import { LazyMap } from "./lazy-map";
import { ToggleButton } from "./ui/button";
import { Card } from "./ui/card";
import { EmptyState, ErrorState, LoadingState } from "./ui/states";
import { StatusLabel } from "./ui/status";
import { Hint, SectionTitle } from "./ui/text";

export function LiveOperations() {
  const { providers, isPending, error, refetch } = useProviders();
  const { ignoredCount } = useLedger();
  const [focusId, setFocusId] = useState<string>();
  const points = useMemo(() => providers.map(providerPoint), [providers]);

  return (
    <Card as="section" aria-labelledby="live-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line px-4 py-3">
        <SectionTitle id="live-heading">Providers</SectionTitle>
        <Hint>Late or repeated updates ignored: <span className="tabular-nums">{ignoredCount}</span></Hint>
      </div>
      {isPending ? (
        <LoadingState label="Loading providers…" className="h-96" />
      ) : error && providers.length === 0 ? (
        <ErrorState title="Providers did not load" message={error.message} onRetry={() => void refetch()} />
      ) : providers.length === 0 ? (
        <EmptyState title="No providers yet" />
      ) : (
        <div className="grid lg:grid-cols-[2fr_1fr]">
          <div className="h-72 lg:h-[clamp(14rem,34vh,26rem)]"><LazyMap points={points} focusId={focusId} label="Map of provider locations" /></div>
          <ul className="max-h-64 divide-y divide-line overflow-y-auto border-t border-line text-sm lg:max-h-[clamp(14rem,34vh,26rem)] lg:border-t-0 lg:border-l" tabIndex={0} aria-label="Provider list">
            {providers.map((provider) => (
              <ProviderRow
                key={provider.id}
                provider={provider}
                focused={provider.id === focusId}
                onFocus={() => setFocusId(provider.id === focusId ? undefined : provider.id)}
              />
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

/** Choosing a provider brings the map to it. Choosing it again shows all of them. */
function ProviderRow({ provider, focused, onFocus }: { provider: ProviderView; focused: boolean; onFocus: () => void }) {
  return (
    <li>
      <ToggleButton
        pressed={focused}
        onClick={onFocus}
        className="block space-y-0.5 border-l-2 border-transparent py-2.5 aria-pressed:border-accent aria-pressed:bg-surface"
      >
        <span className="flex justify-between gap-3">
          <span className="font-medium">{provider.name}</span>
          <StatusLabel {...PROVIDER_STATUS[provider.status]} />
        </span>
        <span className="flex justify-between gap-3 text-muted tabular-nums">
          <span>{formatCoordinates(provider.location)}</span>
          <span>{formatPositionAge(provider.ageMs)}</span>
        </span>
      </ToggleButton>
    </li>
  );
}
