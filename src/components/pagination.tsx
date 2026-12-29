import { PAGE_SIZES } from "@/shared/constants";
import type { ListQuery, RequestPage } from "@/shared/contracts";
import { Button } from "./ui/button";
import { SelectField } from "./ui/field";
import { Hint } from "./ui/text";

export function Pagination({ page: data, onChange }: { page: RequestPage; onChange: (patch: Partial<ListQuery>) => void }) {
  const { page, pageCount, pageSize, total } = data;
  const first = (page - 1) * pageSize + 1;
  return (
    <nav aria-label="Pages" className="flex flex-col gap-3 border-t border-line px-4 py-3 text-sm sm:flex-row sm:items-center sm:gap-6">
      <div className="flex items-center justify-between gap-4 sm:mr-auto">
        <Hint role="status" className="tabular-nums">{first} to {Math.min(first + pageSize - 1, total)} of {total}</Hint>
        <label className="flex items-center gap-2 text-muted">
          Rows
          <SelectField className="w-20" value={pageSize} onChange={(event) => onChange({ pageSize: Number(event.target.value) })}>
            {[...new Set([...PAGE_SIZES, pageSize])].sort((a, b) => a - b).map((size) => <option key={size}>{size}</option>)}
          </SelectField>
        </label>
      </div>
      <div className="flex items-center justify-between gap-3">
        <Button disabled={page <= 1} onClick={() => onChange({ page: page - 1 })}>Previous</Button>
        <span className="tabular-nums">Page {page} of {pageCount}</span>
        <Button disabled={page >= pageCount} onClick={() => onChange({ page: page + 1 })}>Next</Button>
      </div>
    </nav>
  );
}
