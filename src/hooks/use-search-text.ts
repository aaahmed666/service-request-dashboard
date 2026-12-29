import { useEffect, useEffectEvent, useState } from "react";
import { TYPING_DELAY_MS } from "@/lib/constants";

/**
 * The text in the search box, and one `onSearch` when typing pauses. The box is never rebuilt when
 * the URL follows, so it keeps the focus and anything typed in the meantime.
 */
export function useSearchText(value: string, onSearch: (search: string) => void) {
  const [text, setText] = useState(value);
  const [sent, setSent] = useState(value);
  const [seen, setSeen] = useState(value);

  if (value !== seen) {
    setSeen(value);
    // Not our own search coming back, so it changed from outside, for example with "Clear filters".
    if (value !== sent) {
      setText(value);
      setSent(value);
    }
  }

  // An Effect Event sees the newest filters, so a late search never undoes a status chosen meanwhile.
  const send = useEffectEvent(onSearch);
  useEffect(() => {
    const next = text.trim();
    if (next === sent) return;
    const timer = setTimeout(() => {
      setSent(next);
      send(next);
    }, TYPING_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text, sent]);

  const clear = () => {
    setText("");
    setSent("");
    onSearch("");
  };

  return { text, setText, clear };
}
