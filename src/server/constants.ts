import { MINUTE_MS, SECOND_MS } from "@/shared/constants";
import type { User } from "@/shared/contracts";
import type { SecurityEvent } from "./security-log";

/** Fixed values that only the server uses. Keep them out of `src/shared`, or they reach the browser. */

/** All names and accounts are invented. The passwords are public on purpose: this is a local mock. */
export const TEST_USERS: (User & { password: string })[] = [
  { email: "admin@example.com", name: "Amira Nabil", role: "admin", password: "admin-demo-2027" },
  { email: "viewer@example.com", name: "Omar Fathy", role: "viewer", password: "viewer-demo-2027" },
];

export const AREA = { south: 29.98, north: 30.13, west: 31.18, east: 31.42 };
export const FIRST_NAMES = ["Mona", "Karim", "Salma", "Youssef", "Nour", "Tarek", "Hana", "Sherif", "Dina", "Adel", "Laila"];
export const LAST_NAMES = ["Hassan", "Saad", "Mansour", "Ibrahim", "Kamal", "Farouk", "Zaki"];
export const PROVIDER_NAMES = [
  "Swift Couriers", "Nile Transport", "Delta Movers", "Cairo Express", "Orbit Logistics", "Lotus Delivery", "Atlas Services", "Pyramid Freight",
];

/** The oldest requests are finished, then come the accepted ones, and the newest still wait. */
export const SEED = {
  random: 2027,
  requests: 42,
  firstRequestNumber: 1001,
  acceptedFrom: 24,
  pendingFrom: 28,
  requestEveryMs: 17 * MINUTE_MS,
  finishedAfterMs: 9 * MINUTE_MS,
  offlineForMs: 42 * MINUTE_MS,
};

/** Every value without a unit counts ticks. */
export const SIMULATOR = {
  tickMs: SECOND_MS,
  stepDegrees: 0.0009, // about 100 m
  replayEvery: 9,
  statusEvery: 8,
  historySize: 20,
  minPending: 6,
  maxRequests: 300,
  /** This provider loses signal for 25 of every 60 ticks, so the stale state can be seen. */
  flakyProvider: "PRV-6",
  signalCycle: 60,
  signalTicks: 35,
};

export const MAX_SESSION_MINUTES = 24 * 60;
export const DEFAULT_SESSION_MINUTES = 60;
/** OWASP's recommendation for scrypt. */
export const SCRYPT_COST = 2 ** 17;
export const SCRYPT_OPTIONS = { r: 8, p: 1, maxmem: 256 * 1024 * 1024 };
export const SALT_BYTES = 16;
export const HASH_BYTES = 64;
export const TOKEN_BYTES = 32;

export const LOGIN_WINDOW_MS = 15 * MINUTE_MS;
export const MAX_LOGINS_PER_ACCOUNT = 10;
export const MAX_LOGINS_TOTAL = 200;

export const MAX_BODY_BYTES = 10_000;
export const CSV_HEADER = ["Request ID", "Customer", "Provider", "Status", "Created", "Updated"];
export const CSV_FILE_NAME = "requests.csv";
export const ALERT_EVENTS: readonly SecurityEvent[] = ["login_blocked", "csrf_rejected"];
