"use client";

import { useMemo } from "react";
import { useProviders } from "@/hooks/use-providers";
import { useRequest } from "@/hooks/use-requests";
import { isRefusal } from "@/lib/api";
import { DESTINATION_COLOR, NOT_ASSIGNED, PICKUP_COLOR, REQUEST_STATUS } from "@/lib/constants";
import { distanceKm, formatCoordinates, formatDateTime, formatPositionAge } from "@/lib/format";
import { providerPoint, type MapPoint } from "@/lib/map-point";
import { ROUTES } from "@/shared/constants";
import type { ServiceRequest } from "@/shared/contracts";
import { CancelRequest } from "./cancel-request";
import { Contained } from "./crash";
import { LazyMap } from "./lazy-map";
import { RequestProgress } from "./request-progress";
import { Card } from "./ui/card";
import { Detail, DetailList, RouteStop } from "./ui/detail-list";
import { BackIcon } from "./ui/icons";
import { ErrorState, LoadingState } from "./ui/states";
import { StatusBadge } from "./ui/status";
import { Hint, PageTitle, SectionTitle, TextLink } from "./ui/text";

export function RequestDetails({ id }: { id: string }) {
  const { data: request, error, refetch } = useRequest(id);
  const missing = isRefusal(error, "not_found");

  return (
    <>
      <TextLink href={ROUTES.home} className="-my-2 inline-flex min-h-10 items-center gap-1 text-sm"><BackIcon /> Back to dashboard</TextLink>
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
      { id: "pickup", label: "Pickup", color: PICKUP_COLOR, location: request.pickup },
      { id: "destination", label: "Destination", color: DESTINATION_COLOR, location: request.destination },
    ];
    return tracked ? [...route, providerPoint(tracked)] : route;
  }, [request.pickup, request.destination, tracked]);

  const line = useMemo(() => [request.pickup, request.destination], [request.pickup, request.destination]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageTitle className="tabular-nums">{request.id}</PageTitle>
        <CancelRequest request={request} />
      </div>
      <Contained title="The progress did not show"><RequestProgress request={request} /></Contained>
      <Card className="grid overflow-hidden lg:grid-cols-[22rem_1fr]">
        <div className="h-80 md:h-96 lg:order-2 lg:h-auto lg:min-h-[32rem]">
          <LazyMap points={points} line={line} label="Map of pickup and destination" />
        </div>
        <div className="divide-y divide-line border-line max-lg:border-t md:max-lg:grid md:max-lg:grid-cols-2 md:max-lg:divide-x md:max-lg:divide-y-0 lg:border-r">
          <section aria-labelledby="route-heading" className="p-5">
            <SectionTitle id="route-heading">Route</SectionTitle>
            <DetailList>
              <RouteStop label="Pickup" color={PICKUP_COLOR}>{formatCoordinates(request.pickup)}</RouteStop>
              <RouteStop label="Destination" color={DESTINATION_COLOR} last>{formatCoordinates(request.destination)}</RouteStop>
            </DetailList>
            <Hint className="mt-4">{distanceKm(request.pickup, request.destination).toFixed(1)} km in a straight line</Hint>
          </section>
          <section aria-labelledby="details-heading" className="p-5">
            <SectionTitle id="details-heading">Details</SectionTitle>
            <DetailList className="space-y-4">
              <Detail label="Status"><StatusBadge {...REQUEST_STATUS[request.status]} /></Detail>
              <Detail label="Customer">{request.customer}</Detail>
              <Detail label="Provider">{request.provider?.name ?? <span className="font-normal text-muted">{NOT_ASSIGNED}</span>}</Detail>
              {tracked && (
                <Detail label="Provider location">
                  {formatCoordinates(tracked.location)}
                  <span className="block font-normal text-muted">{formatPositionAge(tracked.ageMs)}</span>
                </Detail>
              )}
              <Detail label="Created">{formatDateTime(request.createdAt)}</Detail>
              <Detail label="Last update">{formatDateTime(request.updatedAt)}</Detail>
            </DetailList>
          </section>
        </div>
      </Card>
    </>
  );
}
