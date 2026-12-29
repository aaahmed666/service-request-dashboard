import { NextRequest } from "next/server";
import { createContainer, setContainerForTests, type Container } from "@/server/container";
import { TEST_USERS } from "@/server/constants";
import type { Credentials, ListQuery, User } from "@/shared/contracts";

const START = Date.parse("2027-01-04T09:00:00.000Z");

/** A fresh server with its own clock, a cheap password hash and a silent log. */
export async function startServer() {
  const clock = { now: START };
  const events: string[] = [];
  const container = await createContainer(
    { sessionTtlMs: 60_000, simulateRequests: true, secureCookies: true, scryptN: 2 },
    (event) => void events.push(event),
    () => clock.now,
  );
  setContainerForTests(container);
  return { container, clock, events };
}

export function credentialsFor(role: User["role"]): Credentials {
  const { email, password } = TEST_USERS.find((user) => user.role === role)!;
  return { email, password };
}

export const userFor = (role: User["role"]): User => TEST_USERS.find((user) => user.role === role)!;

export const query = (patch: Partial<ListQuery> = {}): ListQuery =>
  ({ search: "", sort: "createdAt", order: "desc", page: 1, pageSize: 10, ...patch });

export const firstWith = (container: Container, status: ListQuery["status"]) =>
  container.requests.list(query({ status })).items[0]!;

export function httpRequest(path: string, init: { method?: string; headers?: Record<string, string>; body?: string } = {}) {
  return new NextRequest(`http://localhost:3400${path}`, { ...init, headers: { host: "localhost:3400", ...init.headers } });
}

export const segment = <P>(params: P) => ({ params: Promise.resolve(params) });
