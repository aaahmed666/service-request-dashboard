import type { ListQuery } from "@/shared/contracts";

export const keys = {
  session: ["session"] as const,
  providers: ["providers"] as const,
  requests: ["requests"] as const,
  requestPage: (query: ListQuery) => ["requests", query] as const,
  request: (id: string) => ["request", id] as const,
};
