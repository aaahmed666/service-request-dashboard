import type { ComponentProps } from "react";
import { BUTTON_VARIANT } from "./styles";

type Variant = keyof typeof BUTTON_VARIANT;

export function Button({ variant = "secondary", wide = false, ...props }: ComponentProps<"button"> & { variant?: Variant; wide?: boolean }) {
  return <button type="button" {...props} className={`${BUTTON_VARIANT[variant]} ${wide ? "w-full" : ""}`} />;
}

/** Looks like a button and saves a file, so it is a real link that the browser can download. */
export function DownloadLink({ className = "", ...props }: ComponentProps<"a">) {
  return <a download {...props} className={`${BUTTON_VARIANT.secondary} ${className}`} />;
}

/** A small button with only a picture. `label` is its name for screen readers. */
export function IconButton({ label, className = "", ...props }: ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      {...props}
      className={`grid size-8 place-items-center rounded-md text-muted hover:bg-surface hover:text-ink ${className}`}
    />
  );
}

/** A whole area that is switched on and off, such as a count or a list row. */
export function ToggleButton({ pressed, className = "", ...props }: ComponentProps<"button"> & { pressed: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      {...props}
      className={`w-full px-4 text-left transition-colors hover:bg-surface focus-visible:-outline-offset-2 ${className}`}
    />
  );
}
