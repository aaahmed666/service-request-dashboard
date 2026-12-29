import { useEffect, useRef, useState } from "react";
import { REQUEST_STATUS } from "@/lib/format";
import { REQUEST_STATUSES, requestStatusSchema, type ListQuery } from "@/shared/contracts";
import { fieldClass } from "./ui";

const TYPING_DELAY_MS = 300;

export function RequestFilters({ query, onChange }: { query: ListQuery; onChange: (patch: Partial<ListQuery>) => void }) {
  return (
    <div className="flex flex-wrap gap-3 px-4 py-3">
      {/* The key starts the box again when the search changes from outside, for example with "Clear filters". */}
      <SearchBox key={query.search} value={query.search} onChange={(search) => onChange({ search })} />
      <label className="text-sm">
        <span className="sr-only">Status</span>
        <select
          className={fieldClass}
          value={query.status ?? ""}
          onChange={(event) => onChange({ status: requestStatusSchema.optional().catch(undefined).parse(event.target.value) })}
        >
          <option value="">All statuses</option>
          {REQUEST_STATUSES.map((status) => <option key={status} value={status}>{REQUEST_STATUS[status].label}</option>)}
        </select>
      </label>
    </div>
  );
}

function SearchBox({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [text, setText] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <label className="grow text-sm sm:max-w-xs">
      <span className="sr-only">Search requests</span>
      <input
        type="search"
        maxLength={100}
        placeholder="Search ID, customer or provider"
        className={`${fieldClass} w-full`}
        value={text}
        onChange={(event) => {
          const next = event.target.value;
          setText(next);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => onChange(next.trim()), TYPING_DELAY_MS);
        }}
      />
    </label>
  );
}
