"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useProviders } from "@/hooks/use-providers";
import { useRequest } from "@/hooks/use-requests";
import { ApiError } from "@/lib/api";
import { formatAge, formatCoordinates, formatDateTime, PROVIDER_STATUS, REQUEST_STATUS } from "@/lib/format";
import type { ServiceRequest } from "@/shared/contracts";
import { CancelRequest } from "./cancel-request";
import { MapView, type MapPoint } from "./map-view";
import { ErrorState, LoadingState } from "./states";
import { cardClass, StatusLabel } from "./ui";

export function RequestDetails({ id }: { id: string }) {
  const { data: request, error, refetch } = useRequest(id);
  const missing = error instanceof ApiError && error.status === 404;

  return (
    <>
      <Link href="/" className="text-sm text-accent underline-offset-2 hover:underline">Back to dashboard</Link>
      {request ? (
        <Details request={request} />
      ) : missing ? (
        <ErrorState title={`There is no request ${id}`} message="Check the ID, or find the request in the list." />
      ) : error ? (
        <ErrorState title="This request did not load" message={error.message} onRetry={() => void refetch()} />
      ) : (
        <LoadingState label="Loading request…" className="h-96" />
      )}
    </>
  );
}

function Details({ request }: { request: ServiceRequest }) {
  const { providers } = useProviders();
  const provider = providers.find((p) => p.id === request.provider?.id);
  // A finished request no longer follows its provider.
  const tracked = request.status === "accepted" ? provider : undefined;

  const points = useMemo((): MapPoint[] => {
    const route: MapPoint[] = [
      { id: "pickup", label: "Pickup", color: "#a15c07", location: request.pickup },
      { id: "destination", label: "Destination", color: "#14213a", location: request.destination },
    ];
    if (!tracked) return route;
    const { id, name, location, status, stale } = tracked;
    return [...route, { id, label: name, color: PROVIDER_STATUS[status].color, location, faded: stale }];
  }, [request.pickup, request.destination, tracked]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{request.id}</h1>
        <CancelRequest request={request} />
      </div>
      <div className={`${cardClass} grid lg:grid-cols-2`}>
        <dl className="divide-y divide-line text-sm">
          <Row label="Status"><StatusLabel {...REQUEST_STATUS[request.status]} /></Row>
          <Row label="Customer">{request.customer}</Row>
          <Row label="Provider">{request.provider?.name ?? "Not assigned"}</Row>
          {tracked && (
            <Row label="Provider location">
              {formatCoordinates(tracked.location)}
              <span className="block text-muted">{tracked.stale ? "Stale, " : ""}{formatAge(tracked.ageMs)}</span>
            </Row>
          )}
          <Row label="Pickup">{formatCoordinates(request.pickup)}</Row>
          <Row label="Destination">{formatCoordinates(request.destination)}</Row>
          <Row label="Created">{formatDateTime(request.createdAt)}</Row>
          <Row label="Last update">{formatDateTime(request.updatedAt)}</Row>
        </dl>
        <div className="h-72 border-t border-line lg:h-auto lg:min-h-96 lg:border-t-0 lg:border-l">
          <MapView points={points} label="Map of pickup and destination" />
        </div>
      </div>
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[9rem_1fr] gap-3 px-4 py-3">
      <dt className="text-muted">{label}</dt>
      <dd className="tabular-nums">{children}</dd>
    </div>
  );
}
