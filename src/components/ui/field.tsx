import type { ComponentProps } from "react";
import { IconButton } from "./button";
import { ChevronIcon, CloseIcon, SearchIcon } from "./icons";
import { FIELD } from "./styles";

export function TextField({ label, ...props }: ComponentProps<"input"> & { label: string }) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <input {...props} className={`${FIELD} mt-1 w-full`} />
    </label>
  );
}

/** A native select, for the phone's own picker and full keyboard use, drawn like the other fields. */
export function SelectField({ className = "", ...props }: ComponentProps<"select">) {
  return (
    <span className={`relative block ${className}`}>
      <select {...props} className={`${FIELD} w-full appearance-none truncate pr-9`} />
      <ChevronIcon className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted" />
    </span>
  );
}

interface SearchFieldProps extends Omit<ComponentProps<"input">, "value"> {
  value: string;
  /** The key that brings the cursor here. It is shown while the box is empty. */
  shortcut: string;
  onClear: () => void;
}

export function SearchField({ value, shortcut, onClear, className = "", ...props }: SearchFieldProps) {
  return (
    <div className={`relative ${className}`}>
      <SearchIcon className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
      <input
        type="search"
        aria-keyshortcuts={shortcut}
        {...props}
        value={value}
        className={`${FIELD} peer w-full appearance-none pr-10 pl-9 [&::-webkit-search-cancel-button]:hidden`}
      />
      {value ? (
        <IconButton label="Clear search" className="absolute top-1/2 right-1 -translate-y-1/2" onClick={onClear}><CloseIcon /></IconButton>
      ) : (
        <kbd aria-hidden className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rounded border border-line bg-surface px-1.5 text-xs text-muted peer-focus:hidden max-lg:hidden">{shortcut}</kbd>
      )}
    </div>
  );
}
