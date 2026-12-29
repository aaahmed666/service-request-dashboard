import type { z } from "zod";
import {
  errorSchema, providerListSchema, requestPageSchema, serviceRequestSchema, sessionSchema,
  type Credentials, type ListQuery, type SessionInfo,
} from "@/shared/contracts";

export class ApiError extends Error {
  /** `status` is 0 when there was no answer at all. */
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

const UNREACHABLE = "Could not reach the server. Check your connection and try again.";
const TIMEOUT_MS = 15_000;

/** Kept in memory only. It arrives with every sign-in and every `/auth/me`. */
let csrfToken = "";

async function send(path: string, init: RequestInit = {}): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch {
    throw new ApiError(0, "unreachable", UNREACHABLE);
  }
  if (response.ok) return response;
  const body = errorSchema.safeParse(await response.json().catch(() => null));
  const { code, message } = body.success ? body.data.error : { code: "internal", message: "Something went wrong." };
  throw new ApiError(response.status, code, message);
}

async function get<T extends z.ZodType>(path: string, schema: T): Promise<z.output<T>> {
  return schema.parse(await (await send(path)).json());
}

const post = (path: string, body?: unknown) =>
  send(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

function remember(session: SessionInfo): SessionInfo {
  csrfToken = session.csrfToken;
  return session;
}

export function toSearchParams(query: Partial<ListQuery>): string {
  const entries = Object.entries(query).filter(([, value]) => value !== undefined && value !== "");
  return new URLSearchParams(entries.map(([key, value]) => [key, String(value)])).toString();
}

export const exportUrl = (query: ListQuery) => `/api/requests/export?${toSearchParams(query)}`;

export const api = {
  login: async (credentials: Credentials) =>
    remember(sessionSchema.parse(await (await post("/auth/login", credentials)).json())),
  me: async () => remember(await get("/auth/me", sessionSchema)),
  logout: async () => void (await post("/auth/logout")),
  requests: (query: ListQuery) => get(`/requests?${toSearchParams(query)}`, requestPageSchema),
  request: (id: string) => get(`/requests/${encodeURIComponent(id)}`, serviceRequestSchema),
  cancel: async (id: string) =>
    serviceRequestSchema.parse(await (await post(`/requests/${encodeURIComponent(id)}/cancel`)).json()),
  providers: () => get("/providers", providerListSchema),
};
