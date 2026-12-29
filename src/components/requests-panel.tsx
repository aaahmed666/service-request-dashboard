"use client";

import { useListQuery } from "@/hooks/use-list-query";
import { useRequests } from "@/hooks/use-requests";
import { exportUrl } from "@/lib/api";
import { Contained } from "./crash";
import { Pagination } from "./pagination";
import { RequestFilters } from "./request-filters";
import { RequestTable } from "./request-table";
import { StatusCounts } from "./status-counts";
import { Button, DownloadLink } from "./ui/button";
import { Card } from "./ui/card";
import { EmptyState, ErrorState, LoadingState } from "./ui/states";
import { Notice, SectionTitle } from "./ui/text";

/** Counts, then whatever the page puts between them, then the request list. Both come from one API call. */
export function RequestsPanel({ children }: { children: React.ReactNode }) {
  const { query, update } = useListQuery();
  const { data, error, isPending, isPlaceholderData, refetch } = useRequests(query);

  return (
    <>
      <Contained title="The counts did not show">
        <StatusCounts counts={data?.counts} selected={query.status} onSelect={(status) => update({ status })} />
      </Contained>
      <Contained title="This section stopped working">{children}</Contained>
      <Card as="section" aria-labelledby="requests-heading">
        {/* One row on a laptop, so that the first requests are visible without scrolling. */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
          <SectionTitle id="requests-heading">Requests</SectionTitle>
          <DownloadLink href={exportUrl(query)} className="ml-auto lg:order-last">Export CSV</DownloadLink>
          <RequestFilters query={query} onChange={update} />
        </div>
        {error && data && (
          <Notice tone="warning" className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-2">
            This list may be out of date. {error.message} <Button onClick={() => void refetch()}>Try again</Button>
          </Notice>
        )}
        {isPending ? (
          <LoadingState label="Loading requests…" className="h-96" />
        ) : !data ? (
          <ErrorState title="Requests did not load" message={error?.message ?? ""} onRetry={() => void refetch()} />
        ) : data.total === 0 ? (
          <EmptyState title="No requests match these filters">
            <Button onClick={() => update({ search: "", status: undefined })}>Clear filters</Button>
          </EmptyState>
        ) : (
          <div aria-busy={isPlaceholderData} className="transition-opacity aria-busy:opacity-60">
            <Contained title="The list stopped working">
              <RequestTable items={data.items} sort={query.sort} order={query.order} onSort={(sort, order) => update({ sort, order })} />
            </Contained>
            <Pagination page={data} onChange={update} />
          </div>
        )}
      </Card>
    </>
  );
}
