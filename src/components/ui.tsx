import type { ComponentProps } from "react";

const VARIANTS = {
  primary: "bg-ink text-white hover:bg-ink/90",
  secondary: "border border-line bg-white hover:bg-surface",
  danger: "bg-danger text-white hover:bg-danger/90",
};
const button = "inline-flex min-h-10 items-center justify-center rounded-md px-4 text-sm font-medium disabled:opacity-60";

export const buttonClass = (variant: keyof typeof VARIANTS) => `${button} ${VARIANTS[variant]}`;

export function Button({ variant = "secondary", ...props }: ComponentProps<"button"> & { variant?: keyof typeof VARIANTS }) {
  return <button type="button" {...props} className={buttonClass(variant)} />;
}

export const fieldClass = "min-h-10 rounded-md border border-control bg-white px-3 text-sm";
export const cardClass = "rounded-lg border border-line bg-white";

/** A dot and a word. The word carries the meaning; the colour only helps. */
export function StatusLabel({ label, color }: { label: string; color: string }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
      {label}
    </span>
  );
}
