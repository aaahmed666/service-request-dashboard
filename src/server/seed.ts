import type { Coordinates, Provider, RequestStatus, ServiceRequest } from "@/shared/contracts";
import { AREA, FIRST_NAMES, LAST_NAMES, PROVIDER_NAMES, SEED } from "./constants";
import type { Random } from "./random";

export const customerName = (index: number) => `${FIRST_NAMES[index % FIRST_NAMES.length]} ${LAST_NAMES[index % LAST_NAMES.length]}`;
export const requestId = (index: number) => `REQ-${SEED.firstRequestNumber + index}`;

export function randomPoint(random: Random): Coordinates {
  const round = (value: number) => Number(value.toFixed(5));
  return { lat: round(random.between(AREA.south, AREA.north)), lng: round(random.between(AREA.west, AREA.east)) };
}

/** The first four providers are busy with the four accepted requests, and the last one is offline. */
export function seedProviders(random: Random, now: number): Provider[] {
  return PROVIDER_NAMES.map((name, i) => ({
    id: `PRV-${i + 1}`,
    name,
    status: i < 4 ? "busy" : i === PROVIDER_NAMES.length - 1 ? "offline" : "available",
    location: randomPoint(random),
    updatedAt: new Date(i === PROVIDER_NAMES.length - 1 ? now - SEED.offlineForMs : now).toISOString(),
    version: 1,
  }));
}

export function seedRequests(random: Random, providers: readonly Provider[], now: number): ServiceRequest[] {
  return Array.from({ length: SEED.requests }, (_, i) => {
    const status: RequestStatus = i >= SEED.pendingFrom ? "pending" : i >= SEED.acceptedFrom ? "accepted" : i % 3 === 2 ? "cancelled" : "completed";
    const provider = status === "accepted" ? providers[i - SEED.acceptedFrom] : status === "completed" ? random.pick(providers) : undefined;
    const createdAt = now - (SEED.requests - i) * SEED.requestEveryMs;
    return {
      id: requestId(i),
      customer: customerName(i),
      status,
      provider: provider ? { id: provider.id, name: provider.name } : null,
      pickup: randomPoint(random),
      destination: randomPoint(random),
      createdAt: new Date(createdAt).toISOString(),
      updatedAt: new Date(status === "pending" ? createdAt : createdAt + SEED.finishedAfterMs).toISOString(),
      version: 1,
    };
  });
}
