import { HEARTBEAT_MS, MAP_TILES_ORIGIN, MINUTE_MS, SECOND_MS } from "@/shared/constants";
import type { Coordinates, ProviderStatus, RequestStatus, SortField, User } from "@/shared/contracts";
import type { ConnectionStatus } from "./live-connection";

/** Fixed values that only the browser side uses. */

/** Colours that code needs as values, for the map and inline styles. Everything else uses the theme in globals.css. */
export const COLOR = {
  ink: "#14213a", // the same as --color-ink
  surface: "#f5f7fa", // the same as --color-surface
  white: "#ffffff",
  amber: "#a15c07",
  blue: "#2450c8", // the same as --color-accent
  sun: "#e8a13a", // the pickup dot of the app icon
  green: "#0b7a53",
  grey: "#667085",
} as const;

type Labelled = { label: string; color: string };

export const REQUEST_STATUS: Record<RequestStatus, Labelled> = {
  pending: { label: "Pending", color: COLOR.amber },
  accepted: { label: "Accepted", color: COLOR.blue },
  completed: { label: "Completed", color: COLOR.green },
  cancelled: { label: "Cancelled", color: COLOR.grey },
};
export const PROVIDER_STATUS: Record<ProviderStatus, Labelled> = {
  available: { label: "Available", color: COLOR.green },
  busy: { label: "Busy", color: COLOR.blue },
  offline: { label: "Offline", color: COLOR.grey },
};
export const CONNECTION_STATUS: Record<ConnectionStatus, Labelled> = {
  connecting: { label: "Connecting", color: COLOR.grey },
  live: { label: "Live", color: COLOR.green },
  reconnecting: { label: "Reconnecting", color: COLOR.amber },
};
export const ROLE_LABEL: Record<User["role"], string> = { admin: "Operations Admin", viewer: "Read-only Viewer" };
export const NOT_ASSIGNED = "Not assigned";
export const SORT_LABEL: Record<SortField, string> = {
  id: "Request", customer: "Customer", provider: "Provider", status: "Status", createdAt: "Created", updatedAt: "Last update",
};
export const ARIA_SORT = { asc: "ascending", desc: "descending" } as const;

/** The steps a request goes through, and the short way out when it is cancelled. */
export const NORMAL_STEPS: readonly RequestStatus[] = ["pending", "accepted", "completed"];
export const CANCELLED_STEPS: readonly RequestStatus[] = ["pending", "cancelled"];

/** Below these widths the column is left out. Provider and date then appear under the customer and the status. */
export const COLUMN_SHOWN_FROM: Partial<Record<SortField, string>> = {
  provider: "max-md:hidden", createdAt: "max-md:hidden", updatedAt: "max-lg:hidden",
};

export const PICKUP_COLOR = COLOR.amber;
export const DESTINATION_COLOR = COLOR.ink;
export const MAP_STYLE_URL = `${MAP_TILES_ORIGIN}/styles/positron`;
/** More room below, where the map credits cover the picture. */
export const MAP_FIT = { padding: { top: 48, right: 60, bottom: 84, left: 60 }, maxZoom: 14 };
export const MAP_CLOSE_ZOOM = 13;
/** Sharper than this only costs a phone battery and speed. */
export const MAP_MAX_PIXEL_RATIO = 2;
export const MAP_FADED_OPACITY = 0.45;
export const NO_LINE: readonly Coordinates[] = [];
export const EARTH_RADIUS_KM = 6371;

export const DATE_TIME_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export const API_BASE = "/api";
export const EVENTS_URL = `${API_BASE}/events`;
export const UNREACHABLE = "Could not reach the server. Check your connection and try again.";
export const UNREADABLE = "The server sent an answer that this page cannot read. Try again in a moment.";
export const API_TIMEOUT_MS = 15 * SECOND_MS;
export const QUERY_FRESH_MS = 30 * SECOND_MS;
export const MAIN_ID = "main";
export const SEARCH_SHORTCUT = "/";
export const TYPING_DELAY_MS = 300;
export const LIST_RELOAD_DELAY_MS = 300;
export const MAX_RECONNECT_DELAY_MS = 10 * SECOND_MS;
/** Two missed heartbeats, and a little more, mean the stream is dead. */
export const STREAM_SILENCE_MS = 2.5 * HEARTBEAT_MS;
/** Providers report every two seconds. After this long without a report, the position is only the last known one. */
export const STALE_AFTER_MS = 15 * SECOND_MS;

/** What browsers say when a file of the app is gone, which happens to a tab from before a release. */
export const OLD_BUILD_ERROR = /loading (css )?chunk|load chunk|dynamically imported module|importing a module script/i;
export const RELOADED_AT_KEY = "srd:reloaded-at";
export const ONE_RELOAD_MS = MINUTE_MS;
