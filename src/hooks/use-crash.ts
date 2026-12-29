import { useEffect } from "react";
import { isOldBuild, reloadOnce } from "@/lib/old-build";

const reload = () => window.location.reload();

/** What a crash notice says and does. The words are ours: what was thrown goes to the console only. */
export function useCrash(error: unknown, retry: () => void) {
  const old = isOldBuild(error);
  useEffect(() => {
    if (old) reloadOnce();
  }, [old]);
  return old
    ? { message: "A newer version may be out. Reload the page to get it.", action: "Reload", onRetry: reload }
    : { message: "Try again. If it keeps happening, reload the page.", action: "Try again", onRetry: retry };
}
