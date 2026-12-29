import { z } from "zod";

/** The API contract. Route handlers and the client both use these schemas. */

export const REQUEST_STATUSES = ["pending", "accepted", "completed", "cancelled"] as const;
export const PROVIDER_STATUSES = ["available", "busy", "offline"] as const;
export const SORT_FIELDS = ["id", "customer", "provider", "status", "createdAt", "updatedAt"] as const;
export const PAGE_SIZES = [10, 25, 50] as const;

export const requestStatusSchema = z.enum(REQUEST_STATUSES);
export const providerStatusSchema = z.enum(PROVIDER_STATUSES);
export const roleSchema = z.enum(["admin", "viewer"]);

const coordinatesSchema = z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) });
/** Goes up by one on every change of an entity. It decides which of two copies is newer. */
const versionSchema = z.number().int().positive();

export const serviceRequestSchema = z.object({
  id: z.string(),
  customer: z.string(),
  status: requestStatusSchema,
  provider: z.object({ id: z.string(), name: z.string() }).nullable(),
  pickup: coordinatesSchema,
  destination: coordinatesSchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  version: versionSchema,
});

export const providerSchema = z.object({
  id: z.string(),
  name: z.string(),
  status: providerStatusSchema,
  location: coordinatesSchema,
  updatedAt: z.iso.datetime(),
  version: versionSchema,
});

export const listQuerySchema = z.object({
  search: z.string().trim().max(100).default(""),
  status: requestStatusSchema.optional(),
  sort: z.enum(SORT_FIELDS).default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(PAGE_SIZES[0]),
});

export const requestPageSchema = z.object({
  items: z.array(serviceRequestSchema),
  page: z.number(),
  pageSize: z.number(),
  pageCount: z.number(),
  total: z.number(),
  /** Counts for all requests, whatever the filter is. */
  counts: z.record(requestStatusSchema, z.number()),
});

/** `serverTime` lets the client judge how old a location is even when its own clock is wrong. */
export const providerListSchema = z.object({ items: z.array(providerSchema), serverTime: z.iso.datetime() });

export const credentialsSchema = z.object({ email: z.email().max(200), password: z.string().min(1).max(200) });

export const sessionSchema = z.object({
  user: z.object({ email: z.string(), name: z.string(), role: roleSchema }),
  csrfToken: z.string(),
});

const eventBase = { id: z.string(), entityId: z.string(), version: versionSchema, at: z.iso.datetime() };
export const liveEventSchema = z.discriminatedUnion("type", [
  z.object({ ...eventBase, type: z.literal("request.updated"), entity: serviceRequestSchema }),
  z.object({ ...eventBase, type: z.literal("provider.updated"), entity: providerSchema }),
]);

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
export type ErrorCode = keyof typeof ERROR_STATUS;
export const errorSchema = z.object({ error: z.object({ code: z.string(), message: z.string() }) });

export type RequestStatus = z.infer<typeof requestStatusSchema>;
export type ProviderStatus = z.infer<typeof providerStatusSchema>;
export type Coordinates = z.infer<typeof coordinatesSchema>;
export type ServiceRequest = z.infer<typeof serviceRequestSchema>;
export type Provider = z.infer<typeof providerSchema>;
export type ListQuery = z.infer<typeof listQuerySchema>;
export type SortField = ListQuery["sort"];
export type RequestPage = z.infer<typeof requestPageSchema>;
export type ProviderList = z.infer<typeof providerListSchema>;
export type Credentials = z.infer<typeof credentialsSchema>;
export type SessionInfo = z.infer<typeof sessionSchema>;
export type User = SessionInfo["user"];
export type LiveEvent = z.infer<typeof liveEventSchema>;
