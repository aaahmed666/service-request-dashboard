import { SECOND_MS } from "@/shared/constants";
import type { Coordinates } from "@/shared/contracts";
import { DATE_TIME_FORMAT, EARTH_RADIUS_KM, STALE_AFTER_MS } from "./constants";

export const formatDateTime = (iso: string) => DATE_TIME_FORMAT.format(new Date(iso));

export const formatCoordinates = ({ lat, lng }: Coordinates) => `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

/** Straight line between two points (haversine), not the distance by road. */
export function distanceKm(from: Coordinates, to: Coordinates): number {
  const rad = (degrees: number) => (degrees * Math.PI) / 180;
  const h = Math.sin(rad(to.lat - from.lat) / 2) ** 2
    + Math.cos(rad(from.lat)) * Math.cos(rad(to.lat)) * Math.sin(rad(to.lng - from.lng) / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

export function formatAge(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / SECOND_MS));
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  return minutes < 60 ? `${minutes}m ago` : `${Math.floor(minutes / 60)}h ago`;
}

export const isStale = (ageMs: number) => ageMs > STALE_AFTER_MS;

/** The age of a position, with a word of warning when it is only the last known one. */
export const formatPositionAge = (ageMs: number) => `${isStale(ageMs) ? "Stale, " : ""}${formatAge(ageMs)}`;
