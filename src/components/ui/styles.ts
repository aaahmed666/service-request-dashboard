/** Class lists that more than one shared component is built from. */

const BUTTON = "inline-flex min-h-10 items-center justify-center rounded-md px-4 text-sm font-medium transition-colors disabled:opacity-60";
export const BUTTON_VARIANT = {
  primary: `${BUTTON} bg-ink text-white hover:bg-ink/90 active:bg-ink/80`,
  secondary: `${BUTTON} border border-line bg-white hover:border-control hover:bg-surface active:bg-line`,
  danger: `${BUTTON} bg-danger text-white hover:bg-danger/90 active:bg-danger/80`,
};

/** 16 px text on phones: iOS zooms the page into any field with smaller text. */
export const FIELD = "min-h-11 rounded-md border border-control bg-white px-3 text-base text-ink transition-colors hover:border-ink sm:min-h-10 sm:text-sm";

export const TEXT_LINK = "text-accent underline-offset-2 hover:underline";
