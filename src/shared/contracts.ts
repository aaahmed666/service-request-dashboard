import { z } from "zod";
import {
  ERROR_STATUS, MAX_CREDENTIAL_LENGTH, MAX_PAGE, MAX_PAGE_SIZE, MAX_SEARCH_LENGTH, PAGE_SIZES, PROVIDER_STATUSES, REQUEST_STATUSES,
  ROLES, SORT_FIELDS, SORT_ORDERS,
} from "./constants";

// Zod otherwise tries to build functions from text, which our Content Security Policy rightly blocks.
z.config({ jitless: true });

/** The API contract. Route handlers and the client both use these schemas. */

export const requestStatusSchema = z.enum(REQUEST_STATUSES);
export const providerStatusSchema = z.enum(PROVIDER_STATUSES);
export const roleSchema = z.enum(ROLES);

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
  search: z.string().trim().max(MAX_SEARCH_LENGTH).default(""),
  status: requestStatusSchema.optional(),
  sort: z.enum(SORT_FIELDS).default("createdAt"),
  order: z.enum(SORT_ORDERS).default("desc"),
  page: z.coerce.number().int().min(1).max(MAX_PAGE).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(PAGE_SIZES[0]),
});

export const DEFAULT_LIST_QUERY = listQuerySchema.parse({});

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

export const credentialsSchema = z.object({ email: z.email().max(MAX_CREDENTIAL_LENGTH), password: z.string().min(1).max(MAX_CREDENTIAL_LENGTH) });

export const sessionSchema = z.object({
  user: z.object({ email: z.string(), name: z.string(), role: roleSchema }),
  csrfToken: z.string(),
});

const eventBase = { id: z.string(), entityId: z.string(), version: versionSchema, at: z.iso.datetime() };
export const liveEventSchema = z.discriminatedUnion("type", [
  z.object({ ...eventBase, type: z.literal("request.updated"), entity: serviceRequestSchema }),
  z.object({ ...eventBase, type: z.literal("provider.updated"), entity: providerSchema }),
]);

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
