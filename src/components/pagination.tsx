import { PAGE_SIZES, type ListQuery, type RequestPage } from "@/shared/contracts";
import { Button, fieldClass } from "./ui";

export function Pagination({ page: data, onChange }: { page: RequestPage; onChange: (patch: Partial<ListQuery>) => void }) {
  const { page, pageCount, pageSize, total } = data;
  const first = (page - 1) * pageSize + 1;
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3 text-sm">
      <p role="status" className="mr-auto w-full tabular-nums sm:w-auto">{first} to {Math.min(first + pageSize - 1, total)} of {total}</p>
      <label className="flex items-center gap-2">
        Rows
        <select className={fieldClass} value={pageSize} onChange={(event) => onChange({ pageSize: Number(event.target.value) })}>
          {[...new Set([...PAGE_SIZES, pageSize])].sort((a, b) => a - b).map((size) => <option key={size}>{size}</option>)}
        </select>
      </label>
      <Button disabled={page <= 1} onClick={() => onChange({ page: page - 1 })}>Previous</Button>
      <span className="tabular-nums">Page {page} of {pageCount}</span>
      <Button disabled={page >= pageCount} onClick={() => onChange({ page: page + 1 })}>Next</Button>
    </nav>
  );
}
