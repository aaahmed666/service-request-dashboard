"use client";

import { useListQuery } from "@/hooks/use-list-query";
import { useRequests } from "@/hooks/use-requests";
import { exportUrl } from "@/lib/api";
import { Pagination } from "./pagination";
import { RequestFilters } from "./request-filters";
import { RequestTable } from "./request-table";
import { EmptyState, ErrorState, LoadingState } from "./states";
import { StatusCounts } from "./status-counts";
import { Button, buttonClass, cardClass } from "./ui";

/** Counts, then whatever the page puts between them, then the request list. Both come from one API call. */
export function RequestsPanel({ children }: { children: React.ReactNode }) {
  const { query, update } = useListQuery();
  const { data, error, isPending, isPlaceholderData, refetch } = useRequests(query);

  return (
    <>
      <StatusCounts counts={data?.counts} selected={query.status} onSelect={(status) => update({ status })} />
      {children}
      <section aria-labelledby="requests-heading" className={cardClass}>
        <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-3">
          <h2 id="requests-heading" className="font-semibold">Requests</h2>
          <a href={exportUrl(query)} download className={buttonClass("secondary")}>Export CSV</a>
        </div>
        <RequestFilters query={query} onChange={update} />
        {error && data && (
          <p role="alert" className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-2 text-sm">
            This list may be out of date. {error.message} <Button onClick={() => void refetch()}>Try again</Button>
          </p>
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
          <div aria-busy={isPlaceholderData}>
            <RequestTable items={data.items} sort={query.sort} order={query.order} onSort={(sort, order) => update({ sort, order })} />
            <Pagination page={data} onChange={update} />
          </div>
        )}
      </section>
    </>
  );
}
