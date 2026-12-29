import type { ReactNode } from "react";
import { Card } from "./card";

export const Stepper = ({ label, children }: { label: string; children: ReactNode }) => (
  <Card as="ol" aria-label={label} className="flex px-2 py-4 sm:px-5">{children}</Card>
);

interface StepProps {
  label: string;
  /** A time, or a word such as "Not yet". */
  detail: string;
  state: "done" | "current" | "next";
  color: string;
  first: boolean;
  /** Drawn inside the dot. Without one, the dot has a small white centre. */
  icon?: ReactNode;
}

export function Step({ label, detail, state, color, first, icon }: StepProps) {
  const reached = state !== "next";
  return (
    <li aria-current={state === "current" ? "step" : undefined} className="relative flex flex-1 flex-col items-center px-1 text-center text-sm sm:flex-row sm:gap-3 sm:text-left sm:first:flex-none">
      {!first && (
        <span aria-hidden className={`absolute top-3.5 right-1/2 h-0.5 w-full sm:static sm:mx-2 sm:w-auto sm:flex-1 ${reached ? "bg-ink" : "bg-line"}`} />
      )}
      <span
        aria-hidden
        className={`relative z-1 grid size-7 shrink-0 place-items-center rounded-full border-2 ${reached ? "border-transparent text-white" : "border-line bg-white"}`}
        style={reached ? { backgroundColor: state === "current" ? color : "var(--color-ink)" } : undefined}
      >
        {reached && (icon ?? <span className="size-2 rounded-full bg-white" />)}
      </span>
      <span className="mt-2 sm:mt-0">
        <span className={`block ${state === "current" ? "font-semibold" : reached ? "" : "text-muted"}`}>{label}</span>
        <span className="block text-muted tabular-nums">{detail}</span>
      </span>
    </li>
  );
}
