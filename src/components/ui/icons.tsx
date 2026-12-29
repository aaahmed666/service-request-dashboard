/** Decorative: the control around an icon always carries its own name. */
function Icon({ path, className = "" }: { path: string; className?: string }) {
  return (
    <svg
      aria-hidden viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"
      className={`size-4 shrink-0 ${className}`}
    >
      <path d={path} />
    </svg>
  );
}

type Props = { className?: string };

export const SearchIcon = (props: Props) => <Icon {...props} path="M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10ZM10.6 10.6 14 14" />;
export const CloseIcon = (props: Props) => <Icon {...props} path="m4 4 8 8M12 4l-8 8" />;
export const ChevronIcon = (props: Props) => <Icon {...props} path="m4 6 4 4 4-4" />;
export const BackIcon = (props: Props) => <Icon {...props} path="m10 4-4 4 4 4" />;
export const CheckIcon = (props: Props) => <Icon {...props} path="m3.5 8.5 3 3 6-7" />;
/** Both arrows when the column is not sorted, one when it is. */
export const SortIcon = ({ sorted, className }: Props & { sorted: "asc" | "desc" | false }) => (
  <Icon className={className} path={[sorted !== "desc" && "M5 6l3-3 3 3", sorted !== "asc" && "M5 10l3 3 3-3"].filter(Boolean).join("")} />
);
