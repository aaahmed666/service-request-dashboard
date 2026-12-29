import Link from "next/link";
import type { ComponentProps } from "react";
import { TEXT_LINK } from "./styles";

export function PageTitle({ className = "", ...props }: ComponentProps<"h1">) {
  return <h1 {...props} className={`text-2xl font-semibold ${className}`} />;
}

export function SectionTitle(props: ComponentProps<"h2">) {
  return <h2 {...props} className="font-semibold" />;
}

export function TextLink({ className = "", ...props }: ComponentProps<typeof Link>) {
  return <Link {...props} className={`${TEXT_LINK} ${className}`} />;
}

/** `info` is read out politely. `warning` and `error` interrupt, because something did not happen. */
export function Notice({ tone = "info", className = "", ...props }: ComponentProps<"p"> & { tone?: "info" | "warning" | "error" }) {
  return <p role={tone === "info" ? "status" : "alert"} {...props} className={`text-sm ${tone === "error" ? "text-danger" : ""} ${className}`} />;
}

export function Hint({ className = "", ...props }: ComponentProps<"p">) {
  return <p {...props} className={`text-sm text-muted ${className}`} />;
}
