import { CSV_FILE_NAME } from "@/server/constants";
import { protectedRoute, readQuery } from "@/server/http/route";
import { toCsv } from "@/server/services/csv";
import { listQuerySchema } from "@/shared/contracts";

/** Exports every request that matches the filter, not only the page on screen. */
export const GET = protectedRoute(({ request, container }) => {
  const csv = toCsv(container.requests.search(readQuery(request, listQuerySchema)));
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${CSV_FILE_NAME}"` },
  });
});
