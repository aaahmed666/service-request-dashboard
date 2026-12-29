import { createColumnHelper, rowSortingFeature, tableFeatures, useTable, type SortingState } from "@tanstack/react-table";
import Link from "next/link";
import { formatDateTime, REQUEST_STATUS } from "@/lib/format";
import { SORT_FIELDS, type ListQuery, type ServiceRequest } from "@/shared/contracts";
import { StatusLabel } from "./ui";

const features = tableFeatures({ rowSortingFeature });
const column = createColumnHelper<typeof features, ServiceRequest>();

const columns = column.columns([
  column.accessor("id", {
    header: "Request",
    cell: ({ row }) => (
      <Link href={`/requests/${row.original.id}`} className="font-medium text-accent underline-offset-2 hover:underline">
        {row.original.id}
      </Link>
    ),
  }),
  column.accessor("customer", { header: "Customer" }),
  column.accessor((request) => request.provider?.name ?? "Not assigned", { id: "provider", header: "Provider" }),
  column.accessor("status", { header: "Status", cell: ({ getValue }) => <StatusLabel {...REQUEST_STATUS[getValue()]} /> }),
  column.accessor("createdAt", { header: "Created", cell: ({ getValue }) => formatDateTime(getValue()) }),
  column.accessor("updatedAt", { header: "Last update", cell: ({ getValue }) => formatDateTime(getValue()) }),
]);

const ARIA_SORT = { asc: "ascending", desc: "descending" } as const;
const ARROW = { asc: "↑", desc: "↓" };

interface Props extends Pick<ListQuery, "sort" | "order"> {
  items: ServiceRequest[];
  onSort: (sort: ListQuery["sort"], order: ListQuery["order"]) => void;
}

/** TanStack Table holds the columns and sorting state. The server does the sorting itself. */
export function RequestTable({ items, sort, order, onSort }: Props) {
  const sorting: SortingState = [{ id: sort, desc: order === "desc" }];
  const table = useTable({
    features,
    columns,
    data: items,
    getRowId: (request) => request.id,
    manualSorting: true,
    enableSortingRemoval: false,
    state: { sorting },
    onSortingChange: (updater) => {
      const [next] = typeof updater === "function" ? updater(sorting) : updater;
      const field = SORT_FIELDS.find((name) => name === next?.id);
      if (next && field) onSort(field, next.desc ? "desc" : "asc");
    },
  });

  return (
    <div className="overflow-x-auto border-t border-line" tabIndex={0} role="region" aria-label="Request list">
      <table className="w-full min-w-[52rem] text-left text-sm">
        <thead className="bg-surface">
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => {
                const sorted = header.column.getIsSorted();
                return (
                  <th key={header.id} scope="col" aria-sort={sorted ? ARIA_SORT[sorted] : undefined} className="px-4 py-1 font-medium">
                    <button type="button" className="min-h-8 whitespace-nowrap" onClick={header.column.getToggleSortingHandler()}>
                      <table.FlexRender header={header} /> <span aria-hidden>{sorted && ARROW[sorted]}</span>
                    </button>
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody className="divide-y divide-line border-t border-line">
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} className="hover:bg-surface">
              {row.getAllCells().map((cell) => (
                <td key={cell.id} className="px-4 py-3 whitespace-nowrap tabular-nums"><table.FlexRender cell={cell} /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
