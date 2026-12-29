import { REQUEST_STATUS } from "@/lib/constants";
import { REQUEST_STATUSES } from "@/shared/constants";
import type { RequestPage, RequestStatus } from "@/shared/contracts";
import { ToggleButton } from "./ui/button";
import { Card } from "./ui/card";
import { ShareBar, StatusLabel } from "./ui/status";

interface Props {
  counts?: RequestPage["counts"];
  selected?: RequestStatus;
  onSelect: (status: RequestStatus | undefined) => void;
}

/** Each count is also the quickest way to filter the list by that status. The bar shows each one's share. */
export function StatusCounts({ counts, selected, onSelect }: Props) {
  return (
    <Card as="section" aria-label="Requests by status" className="overflow-hidden">
      <ShareBar parts={counts ? REQUEST_STATUSES.map((id) => ({ id, value: counts[id], color: REQUEST_STATUS[id].color })) : []} />
      <div className="grid grid-cols-2 gap-px bg-line lg:grid-cols-4">
        {REQUEST_STATUSES.map((status) => (
          <ToggleButton
            key={status}
            pressed={selected === status}
            onClick={() => onSelect(selected === status ? undefined : status)}
            className="flex items-center justify-between gap-3 bg-white py-3 text-sm aria-pressed:bg-accent-soft aria-pressed:font-medium"
          >
            <StatusLabel {...REQUEST_STATUS[status]} />
            <span data-testid={`count-${status}`} className="text-xl font-semibold tabular-nums">{counts?.[status] ?? "–"}</span>
          </ToggleButton>
        ))}
      </div>
    </Card>
  );
}
