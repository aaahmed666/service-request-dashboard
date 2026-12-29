import { useEffect, useRef } from "react";
import { useSearchText } from "@/hooks/use-search-text";
import { REQUEST_STATUS, SEARCH_SHORTCUT, SORT_LABEL } from "@/lib/constants";
import { MAX_SEARCH_LENGTH, REQUEST_STATUSES, SORT_FIELDS, SORT_ORDERS } from "@/shared/constants";
import { requestStatusSchema, type ListQuery } from "@/shared/contracts";
import { SearchField, SelectField } from "./ui/field";

interface Props {
  query: ListQuery;
  onChange: (patch: Partial<ListQuery>) => void;
}

const orderLabel = (field: ListQuery["sort"], order: ListQuery["order"]) =>
  field === "createdAt" || field === "updatedAt"
    ? order === "desc" ? "newest first" : "oldest first"
    : order === "desc" ? "Z to A" : "A to Z";

export function RequestFilters({ query, onChange }: Props) {
  return (
    <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto lg:flex-1">
      <SearchBox value={query.search} onSearch={(search) => onChange({ search })} />
      <SelectField
        aria-label="Status"
        className="sm:w-44"
        value={query.status ?? ""}
        onChange={(event) => onChange({ status: requestStatusSchema.optional().catch(undefined).parse(event.target.value) })}
      >
        <option value="">All statuses</option>
        {REQUEST_STATUSES.map((status) => <option key={status} value={status}>{REQUEST_STATUS[status].label}</option>)}
      </SelectField>
      {/* Small screens leave out some columns, and their headers with them. This keeps every order reachable. */}
      <SelectField
        aria-label="Sort by"
        className="sm:w-56 lg:hidden"
        value={`${query.sort} ${query.order}`}
        onChange={(event) => {
          const [field, order] = event.target.value.split(" ");
          const sort = SORT_FIELDS.find((name) => name === field);
          if (sort) onChange({ sort, order: order === "asc" ? "asc" : "desc" });
        }}
      >
        {SORT_FIELDS.flatMap((field) => SORT_ORDERS.map((order) => (
          <option key={`${field} ${order}`} value={`${field} ${order}`}>{SORT_LABEL[field]}, {orderLabel(field, order)}</option>
        )))}
      </SelectField>
    </div>
  );
}

function SearchBox({ value, onSearch }: { value: string; onSearch: (search: string) => void }) {
  const { text, setText, clear } = useSearchText(value, onSearch);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const busy = event.target instanceof Element && event.target.closest("input, select, textarea, [role=dialog]");
      if (event.key !== SEARCH_SHORTCUT || event.ctrlKey || event.metaKey || event.altKey || busy) return;
      event.preventDefault(); // or the slash is typed into the box
      input.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <SearchField
      ref={input}
      aria-label="Search requests"
      placeholder="ID, customer or provider…"
      name="search"
      autoComplete="off"
      spellCheck={false}
      maxLength={MAX_SEARCH_LENGTH}
      shortcut={SEARCH_SHORTCUT}
      className="min-w-0 sm:max-w-md sm:flex-1"
      value={text}
      onChange={(event) => setText(event.target.value)}
      onClear={() => {
        clear();
        input.current?.focus();
      }}
    />
  );
}
