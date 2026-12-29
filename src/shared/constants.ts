/** Fixed values that the server and the browser must agree on. No imports, so any file can use them. */

export const APP_NAME = "Service requests";
export const APP_SHORT_NAME = "Requests";
export const APP_DESCRIPTION = "Operations dashboard for service requests and providers.";

export const SECOND_MS = 1000;
export const MINUTE_MS = 60 * SECOND_MS;

export const REQUEST_STATUSES = ["pending", "accepted", "completed", "cancelled"] as const;
export const PROVIDER_STATUSES = ["available", "busy", "offline"] as const;
export const ROLES = ["admin", "viewer"] as const;
export const SORT_FIELDS = ["id", "customer", "provider", "status", "createdAt", "updatedAt"] as const;
export const SORT_ORDERS = ["desc", "asc"] as const;
export const PAGE_SIZES = [10, 25, 50] as const;

export const MAX_SEARCH_LENGTH = 100;
export const MAX_CREDENTIAL_LENGTH = 200;
export const MAX_PAGE = 100_000;
export const MAX_PAGE_SIZE = 100;

export const ROUTES = { home: "/", login: "/login", sessionEnded: "/login?expired=1", requests: "/requests" } as const;
export const SESSION_COOKIE = "srd_session";
export const CSRF_HEADER = "x-csrf-token";
export const MAP_TILES_ORIGIN = "https://tiles.openfreemap.org";

/** Names of the messages on the live stream. */
export const STREAM_EVENT = { ready: "ready", change: "change", heartbeat: "heartbeat", sessionEnded: "session-ended" } as const;
export const HEARTBEAT_MS = 10 * SECOND_MS;

export const ERROR_STATUS = {
  invalid_request: 400,
  unauthenticated: 401,
  invalid_credentials: 401,
  forbidden: 403,
  csrf_rejected: 403,
  not_found: 404,
  wrong_status: 409,
  too_many_attempts: 429,
  internal: 500,
} as const;
