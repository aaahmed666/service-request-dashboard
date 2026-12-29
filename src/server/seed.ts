import type { Coordinates, Provider, RequestStatus, ServiceRequest, User } from "@/shared/contracts";
import type { Random } from "./random";

/** All names and accounts are invented. The passwords are public on purpose: this is a local mock. */
export const TEST_USERS: (User & { password: string })[] = [
  { email: "admin@example.com", name: "Amira Nabil", role: "admin", password: "admin-demo-2027" },
  { email: "viewer@example.com", name: "Omar Fathy", role: "viewer", password: "viewer-demo-2027" },
];

export const AREA = { south: 29.98, north: 30.13, west: 31.18, east: 31.42 };

const FIRST = ["Mona", "Karim", "Salma", "Youssef", "Nour", "Tarek", "Hana", "Sherif", "Dina", "Adel", "Laila"];
const LAST = ["Hassan", "Saad", "Mansour", "Ibrahim", "Kamal", "Farouk", "Zaki"];
const PROVIDERS = [
  "Swift Couriers", "Nile Transport", "Delta Movers", "Cairo Express", "Orbit Logistics", "Lotus Delivery", "Atlas Services", "Pyramid Freight",
];
const MINUTE = 60_000;

export const customerName = (index: number) => `${FIRST[index % FIRST.length]} ${LAST[index % LAST.length]}`;
export const requestId = (index: number) => `REQ-${1001 + index}`;

export function randomPoint(random: Random): Coordinates {
  const round = (value: number) => Number(value.toFixed(5));
  return { lat: round(random.between(AREA.south, AREA.north)), lng: round(random.between(AREA.west, AREA.east)) };
}

/** The first four providers are busy with the four accepted requests, and the last one is offline. */
export function seedProviders(random: Random, now: number): Provider[] {
  return PROVIDERS.map((name, i) => ({
    id: `PRV-${i + 1}`,
    name,
    status: i < 4 ? "busy" : i === PROVIDERS.length - 1 ? "offline" : "available",
    location: randomPoint(random),
    updatedAt: new Date(i === PROVIDERS.length - 1 ? now - 42 * MINUTE : now).toISOString(),
    version: 1,
  }));
}

const REQUEST_COUNT = 42;

export function seedRequests(random: Random, providers: readonly Provider[], now: number): ServiceRequest[] {
  return Array.from({ length: REQUEST_COUNT }, (_, i) => {
    // The oldest are finished, then come the accepted ones, and the newest 14 still wait.
    const status: RequestStatus = i >= 28 ? "pending" : i >= 24 ? "accepted" : i % 3 === 2 ? "cancelled" : "completed";
    const provider = status === "accepted" ? providers[i - 24] : status === "completed" ? random.pick(providers) : undefined;
    const createdAt = now - (REQUEST_COUNT - i) * 17 * MINUTE;
    return {
      id: requestId(i),
      customer: customerName(i),
      status,
      provider: provider ? { id: provider.id, name: provider.name } : null,
      pickup: randomPoint(random),
      destination: randomPoint(random),
      createdAt: new Date(createdAt).toISOString(),
      updatedAt: new Date(status === "pending" ? createdAt : createdAt + 9 * MINUTE).toISOString(),
      version: 1,
    };
  });
}
