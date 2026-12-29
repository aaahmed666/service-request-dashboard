import type { ComponentProps, ReactNode } from "react";

export function DetailList({ className = "", ...props }: ComponentProps<"dl">) {
  return <dl {...props} className={`mt-4 text-sm ${className}`} />;
}

export function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium tabular-nums">{children}</dd>
    </div>
  );
}

/** The dot has the colour of the same point on the map, and the dashes repeat the line between them. */
export function RouteStop({ label, color, last = false, children }: { label: string; color: string; last?: boolean; children: ReactNode }) {
  return (
    <div className={`relative pl-7 ${last ? "" : "pb-6"}`}>
      <dt className="text-muted">
        {!last && <span aria-hidden className="absolute top-4 bottom-0 left-[5px] border-l-2 border-dashed border-control" />}
        <span aria-hidden className="absolute top-1 left-0 size-3 rounded-full" style={{ backgroundColor: color }} />
        {label}
      </dt>
      <dd className="font-medium tabular-nums">{children}</dd>
    </div>
  );
}
