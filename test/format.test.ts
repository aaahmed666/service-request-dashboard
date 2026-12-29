import { expect, it } from "vitest";
import { STALE_AFTER_MS } from "@/lib/constants";
import { distanceKm, formatAge, formatCoordinates, isStale } from "@/lib/format";

it("measures a straight line: one degree of latitude is about 111 km", () => {
  expect(distanceKm({ lat: 30, lng: 31 }, { lat: 31, lng: 31 })).toBeCloseTo(111.2, 1);
  expect(distanceKm({ lat: 30, lng: 31 }, { lat: 30, lng: 31 })).toBe(0);
});

it("writes an age in the largest whole unit, and never a negative one", () => {
  expect([-500, 4_000, 61_000, 7_200_000].map(formatAge)).toEqual(["0s ago", "4s ago", "1m ago", "2h ago"]);
});

it("writes coordinates with five decimals", () => {
  expect(formatCoordinates({ lat: 30.1, lng: 31.234567 })).toBe("30.10000, 31.23457");
});

it("calls a location stale only after the limit", () => {
  expect(isStale(STALE_AFTER_MS)).toBe(false);
  expect(isStale(STALE_AFTER_MS + 1)).toBe(true);
});
