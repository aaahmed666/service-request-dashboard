import { REQUEST_STATUS } from "@/lib/format";
import { REQUEST_STATUSES, type RequestPage, type RequestStatus } from "@/shared/contracts";
import { StatusLabel } from "./ui";

interface Props {
  counts?: RequestPage["counts"];
  selected?: RequestStatus;
  onSelect: (status: RequestStatus | undefined) => void;
}

/** Each count is also the quickest way to filter the list by that status. */
export function StatusCounts({ counts, selected, onSelect }: Props) {
  return (
    <section aria-label="Requests by status" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {REQUEST_STATUSES.map((status) => (
        <button
          key={status}
          type="button"
          aria-pressed={selected === status}
          onClick={() => onSelect(selected === status ? undefined : status)}
          className="rounded-lg border border-line bg-white p-4 text-left text-sm hover:border-control aria-pressed:border-accent aria-pressed:ring-1 aria-pressed:ring-accent"
        >
          <StatusLabel {...REQUEST_STATUS[status]} />
          <span data-testid={`count-${status}`} className="mt-1 block text-2xl font-semibold tabular-nums">{counts?.[status] ?? "–"}</span>
        </button>
      ))}
    </section>
  );
}
