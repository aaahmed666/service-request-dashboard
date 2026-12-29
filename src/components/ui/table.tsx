import type { ComponentProps, ReactNode } from "react";
import { ARIA_SORT } from "@/lib/constants";
import { SortIcon } from "./icons";
import { TextLink } from "./text";

const EDGES = "px-2 first:pl-4 last:pr-4 sm:px-4";

/** Scrolls sideways inside its own box, also with the keyboard, so the page itself never does. */
export function Table({ label, head, children }: { label: string; head: ReactNode; children: ReactNode }) {
  return (
    <div className="overflow-x-auto border-t border-line" tabIndex={0} role="region" aria-label={label}>
      <table className="w-full text-left text-sm">
        <thead className="bg-surface">{head}</thead>
        <tbody className="divide-y divide-line border-t border-line">{children}</tbody>
      </table>
    </div>
  );
}

interface SortHeaderProps {
  sorted: "asc" | "desc" | false;
  onSort?: (event: unknown) => void;
  className?: string;
  children: ReactNode;
}

export function SortHeader({ sorted, onSort, className = "", children }: SortHeaderProps) {
  return (
    <th scope="col" aria-sort={sorted ? ARIA_SORT[sorted] : undefined} className={`${EDGES} py-1 font-medium ${className}`}>
      <button
        type="button"
        className={`-mx-1 inline-flex min-h-9 items-center gap-1 rounded px-1 whitespace-nowrap hover:text-ink ${sorted ? "" : "text-muted"}`}
        onClick={onSort}
      >
        {children} <SortIcon sorted={sorted} className={sorted ? "text-accent" : "opacity-60 max-sm:hidden"} />
      </button>
    </th>
  );
}

export const HeadRow = (props: ComponentProps<"tr">) => <tr {...props} />;

export const Row = (props: ComponentProps<"tr">) => <tr {...props} className="group relative transition-colors hover:bg-surface" />;

export const Cell = ({ className = "", ...props }: ComponentProps<"td">) => (
  <td {...props} className={`${EDGES} py-3 tabular-nums md:whitespace-nowrap ${className}`} />
);

/** The link covers its whole row, so a finger does not have to hit the words. */
export const RowLink = (props: ComponentProps<typeof TextLink>) => (
  <TextLink {...props} className="font-medium after:absolute after:inset-0 group-hover:underline" />
);
