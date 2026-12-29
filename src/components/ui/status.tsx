interface Props {
  label: string;
  color: string;
}

/** A dot and a word. The word carries the meaning; the colour only helps. */
export function StatusLabel({ label, color }: Props) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
      {label}
    </span>
  );
}

/** The same dot and word on a light tint, for places where the status must be found at a glance. */
export function StatusBadge({ label, color }: Props) {
  return (
    <span className="inline-flex rounded-full py-1 pr-3 pl-2.5" style={{ backgroundColor: `color-mix(in srgb, ${color} 12%, white)` }}>
      <StatusLabel label={label} color={color} />
    </span>
  );
}

/** One thin bar cut into shares. Decoration: the same numbers are always written beside it. */
export function ShareBar({ parts }: { parts: { id: string; value: number; color: string }[] }) {
  return (
    <div aria-hidden className="flex h-1.5 gap-px bg-line">
      {parts.map(({ id, value, color }) => (
        <span key={id} className="transition-[flex-grow] duration-300" style={{ flexGrow: value, backgroundColor: color }} />
      ))}
    </div>
  );
}
