import { OLD_BUILD_ERROR, ONE_RELOAD_MS, RELOADED_AT_KEY } from "./constants";

/**
 * A tab that was open during a release asks for files that the server no longer has. Trying again
 * cannot help it: only a new page knows the new addresses.
 */
export const isOldBuild = (error: unknown): boolean =>
  error instanceof Error && (error.name === "ChunkLoadError" || OLD_BUILD_ERROR.test(error.message));

/** Loads the page again by itself, at most once a minute, and never without a connection. */
export function reloadOnce(reload = () => window.location.reload()): boolean {
  if (!navigator.onLine) return false;
  try {
    if (Date.now() - Number(window.sessionStorage.getItem(RELOADED_AT_KEY)) < ONE_RELOAD_MS) return false;
    window.sessionStorage.setItem(RELOADED_AT_KEY, String(Date.now()));
  } catch {
    return false; // Without a memory it could reload for ever, so the person presses the button.
  }
  reload();
  return true;
}
