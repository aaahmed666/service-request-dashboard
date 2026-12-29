import type { Coordinates, ProviderStatus, RequestStatus } from "@/shared/contracts";

export const REQUEST_STATUS: Record<RequestStatus, { label: string; color: string }> = {
  pending: { label: "Pending", color: "#a15c07" },
  accepted: { label: "Accepted", color: "#2450c8" },
  completed: { label: "Completed", color: "#0b7a53" },
  cancelled: { label: "Cancelled", color: "#667085" },
};

export const PROVIDER_STATUS: Record<ProviderStatus, { label: string; color: string }> = {
  available: { label: "Available", color: "#0b7a53" },
  busy: { label: "Busy", color: "#2450c8" },
  offline: { label: "Offline", color: "#667085" },
};

const dateTime = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));

export const formatCoordinates = ({ lat, lng }: Coordinates) => `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

export function formatAge(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  return minutes < 60 ? `${minutes}m ago` : `${Math.floor(minutes / 60)}h ago`;
}

/** Providers report every two seconds. After this long without a report, the position is only the last known one. */
export const STALE_AFTER_MS = 15_000;
export const isStale = (ageMs: number) => ageMs > STALE_AFTER_MS;
