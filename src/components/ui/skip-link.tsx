import { MAIN_ID } from "@/lib/constants";
import { BUTTON_VARIANT } from "./styles";

/** The first stop with the Tab key, and invisible until then: past the header, straight to the content. */
export const SkipLink = () => (
  <a href={`#${MAIN_ID}`} className={`${BUTTON_VARIANT.primary} fixed top-2 left-2 z-20 not-focus:sr-only`}>Skip to content</a>
);
