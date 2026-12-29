import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toSearchParams } from "@/lib/api";
import { listQuerySchema, type ListQuery } from "@/shared/contracts";

const DEFAULTS = listQuerySchema.parse({});

/** The filter, order and page live in the URL, so a view can be reloaded, shared and reached with Back. */
export function useListQuery() {
  const router = useRouter();
  const pathname = usePathname();
  const parsed = listQuerySchema.safeParse(Object.fromEntries(useSearchParams()));
  const query: ListQuery = parsed.success ? parsed.data : DEFAULTS;

  /** Any change except a page change returns to page 1. */
  const update = (patch: Partial<ListQuery>) => {
    const next = { ...query, page: 1, ...patch };
    const changed = Object.entries(next).filter(([key, value]) => value !== DEFAULTS[key as keyof ListQuery]);
    const params = toSearchParams(Object.fromEntries(changed));
    router.replace(params ? `${pathname}?${params}` : pathname, { scroll: false });
  };

  return { query, update };
}
