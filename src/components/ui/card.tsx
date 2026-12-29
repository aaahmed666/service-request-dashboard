import type { ComponentProps } from "react";

type CardTag = "div" | "section" | "form" | "ol";
type CardProps = { [Tag in CardTag]: ComponentProps<Tag> & { as: Tag } }[CardTag] | (ComponentProps<"div"> & { as?: undefined });

/** The white box that everything sits in. `as` keeps the right element for the content. */
export function Card(props: CardProps) {
  // Callers are checked against their own element. In here only the class changes, so one element stands for all.
  const { as: Tag = "div", className = "", ...rest } = props as ComponentProps<"div"> & { as?: "div" };
  return <Tag {...rest} className={`rounded-lg border border-line bg-white ${className}`} />;
}
