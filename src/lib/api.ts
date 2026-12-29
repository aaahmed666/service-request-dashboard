import type { z } from "zod";
import {
  errorSchema, providerListSchema, requestPageSchema, serviceRequestSchema, sessionSchema,
  type Credentials, type ErrorCode, type ListQuery, type SessionInfo,
} from "@/shared/contracts";
import { CSRF_HEADER } from "@/shared/constants";
import { API_BASE, API_TIMEOUT_MS, UNREACHABLE, UNREADABLE } from "./constants";

export class ApiError extends Error {
  /** `status` is 0 when there was no answer at all. */
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

/** True when the server refused with this error. */
export const isRefusal = (error: unknown, code: ErrorCode): error is ApiError => error instanceof ApiError && error.code === code;

/** Kept in memory only. It arrives with every sign-in and every `/auth/me`. */
let csrfToken = "";

async function send(path: string, init: RequestInit = {}): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...init, signal: AbortSignal.timeout(API_TIMEOUT_MS) });
  } catch {
    throw new ApiError(0, "unreachable", UNREACHABLE);
  }
  if (response.ok) return response;
  const body = errorSchema.safeParse(await response.json().catch(() => null));
  const { code, message } = body.success ? body.data.error : { code: "internal", message: "Something went wrong." };
  throw new ApiError(response.status, code, message);
}

/** An answer of the wrong shape becomes an ordinary error with our words, and never reaches the screen as data. */
async function read<T extends z.ZodType>(schema: T, sent: Promise<Response>): Promise<z.output<T>> {
  const response = await sent;
  const answer = schema.safeParse(await response.json().catch(() => null));
  if (!answer.success) throw new ApiError(response.status, "unreadable", UNREADABLE);
  return answer.data;
}

const get = <T extends z.ZodType>(path: string, schema: T) => read(schema, send(path));

const post = (path: string, body?: unknown) =>
  send(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", [CSRF_HEADER]: csrfToken },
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

export const exportUrl = (query: ListQuery) => `${API_BASE}/requests/export?${toSearchParams(query)}`;

export const api = {
  login: async (credentials: Credentials) => remember(await read(sessionSchema, post("/auth/login", credentials))),
  me: async () => remember(await get("/auth/me", sessionSchema)),
  logout: async () => void (await post("/auth/logout")),
  requests: (query: ListQuery) => get(`/requests?${toSearchParams(query)}`, requestPageSchema),
  request: (id: string) => get(`/requests/${encodeURIComponent(id)}`, serviceRequestSchema),
  cancel: (id: string) => read(serviceRequestSchema, post(`/requests/${encodeURIComponent(id)}/cancel`)),
  providers: () => get("/providers", providerListSchema),
};
