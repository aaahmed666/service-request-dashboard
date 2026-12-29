import { eventStream } from "@/server/http/event-stream";
import { protectedRoute } from "@/server/http/route";
import { SESSION_COOKIE } from "@/shared/session-cookie-name";

export const GET = protectedRoute(({ request, container }) => {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  return eventStream({
    signal: request.signal,
    subscribe: (listener) => container.bus.subscribe(listener),
    isAllowed: () => container.auth.findSession(token) !== null,
  });
});
