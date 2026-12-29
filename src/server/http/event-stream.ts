import { HEARTBEAT_MS, STREAM_EVENT } from "@/shared/constants";
import type { LiveEvent } from "@/shared/contracts";

interface Options {
  signal: AbortSignal;
  subscribe: (listener: (event: LiveEvent) => void) => () => void;
  /** Checked on every heartbeat, because a stream can outlive its session. */
  isAllowed: () => boolean;
}

/** Server-Sent Events: changes as messages, a heartbeat, and a notice when the session ends. */
export function eventStream({ signal, subscribe, isAllowed }: Options): Response {
  const encoder = new TextEncoder();
  let stop = () => {};

  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (name: string, data: unknown) =>
        controller.enqueue(encoder.encode(`event: ${name}\ndata: ${JSON.stringify(data)}\n\n`));
      const unsubscribe = subscribe((event) => send(STREAM_EVENT.change, event));
      const heartbeat = setInterval(() => {
        if (isAllowed()) return send(STREAM_EVENT.heartbeat, {});
        send(STREAM_EVENT.sessionEnded, {});
        stop();
        controller.close();
      }, HEARTBEAT_MS);
      stop = () => {
        clearInterval(heartbeat);
        unsubscribe();
      };
      signal.addEventListener("abort", stop, { once: true });
      send(STREAM_EVENT.ready, {});
    },
    cancel: () => stop(),
  });

  // "no-transform" stops the server from compressing the stream, which would hold events back.
  return new Response(body, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform" } });
}
