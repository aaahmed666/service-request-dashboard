import { createColumnHelper, rowSortingFeature, tableFeatures, useTable, type SortingState } from "@tanstack/react-table";
import { COLUMN_SHOWN_FROM, NOT_ASSIGNED, REQUEST_STATUS, SORT_LABEL } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { ROUTES, SORT_FIELDS } from "@/shared/constants";
import type { ListQuery, ServiceRequest, SortField } from "@/shared/contracts";
import { StatusBadge } from "./ui/status";
import { Cell, HeadRow, Row, RowLink, SortHeader, Table } from "./ui/table";

const features = tableFeatures({ rowSortingFeature });
const column = createColumnHelper<typeof features, ServiceRequest>();

const columns = column.columns([
  column.accessor("id", {
    header: SORT_LABEL.id,
    cell: ({ row }) => <RowLink href={`${ROUTES.requests}/${row.original.id}`}>{row.original.id}</RowLink>,
  }),
  column.accessor("customer", {
    header: SORT_LABEL.customer,
    cell: ({ row }) => (
      <>
        {row.original.customer}
        <span className="block text-muted md:hidden">{row.original.provider?.name ?? NOT_ASSIGNED}</span>
      </>
    ),
  }),
  column.accessor((request) => request.provider?.name, {
    id: "provider",
    header: SORT_LABEL.provider,
    cell: ({ getValue }) => getValue() ?? <span className="text-muted">{NOT_ASSIGNED}</span>,
  }),
  column.accessor("status", { header: SORT_LABEL.status, cell: ({ row }) => (
    <>
      <StatusBadge {...REQUEST_STATUS[row.original.status]} />
      <span className="mt-1 block whitespace-nowrap text-muted md:hidden">{formatDateTime(row.original.createdAt)}</span>
    </>
  ) }),
  column.accessor("createdAt", { header: SORT_LABEL.createdAt, cell: ({ getValue }) => formatDateTime(getValue()) }),
  column.accessor("updatedAt", { header: SORT_LABEL.updatedAt, cell: ({ getValue }) => formatDateTime(getValue()) }),
]);

const shownFrom = (columnId: string) => COLUMN_SHOWN_FROM[columnId as SortField] ?? "";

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
    <Table
      label="Request list"
      head={table.getHeaderGroups().map((group) => (
        <HeadRow key={group.id}>
          {group.headers.map((header) => (
            <SortHeader key={header.id} sorted={header.column.getIsSorted()} onSort={header.column.getToggleSortingHandler()} className={shownFrom(header.column.id)}>
              <table.FlexRender header={header} />
            </SortHeader>
          ))}
        </HeadRow>
      ))}
    >
      {table.getRowModel().rows.map((row) => (
        <Row key={row.id}>
          {row.getAllCells().map((cell) => (
            <Cell key={cell.id} className={shownFrom(cell.column.id)}><table.FlexRender cell={cell} /></Cell>
          ))}
        </Row>
      ))}
    </Table>
  );
}
