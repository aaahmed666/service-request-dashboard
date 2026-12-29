import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useLedger, useSessionEnded } from "@/components/app-providers";
import { api } from "@/lib/api";
import { applyEvent } from "@/lib/cache";
import { EVENTS_URL, LIST_RELOAD_DELAY_MS } from "@/lib/constants";
import { LiveConnection, type ConnectionStatus } from "@/lib/live-connection";
import { keys } from "@/lib/query-keys";

/** Connects the event stream to the query cache for as long as the signed-in pages are open. */
export function useLive(): ConnectionStatus {
  const client = useQueryClient();
  const ledger = useLedger();
  const onSessionEnded = useSessionEnded();
  const [status, setStatus] = useState<ConnectionStatus>("connecting");

  useEffect(() => {
    let reload: ReturnType<typeof setTimeout> | undefined;
    // Several events often arrive together. One reload covers them all.
    const reloadLists = () => {
      clearTimeout(reload);
      reload = setTimeout(() => void client.invalidateQueries({ queryKey: keys.requests }), LIST_RELOAD_DELAY_MS);
    };
    const connection = new LiveConnection({
      open: () => new EventSource(EVENTS_URL),
      onEvent: (event) => {
        if (applyEvent(client, ledger, event)) reloadLists();
      },
      resync: async () => {
        // Also finds out whether the session is still valid. A 401 here goes to the sign-in page.
        await client.fetchQuery({ queryKey: keys.session, queryFn: api.me, staleTime: 0 });
        await client.invalidateQueries({ predicate: (query) => query.queryKey[0] !== keys.session[0] });
      },
      onStatus: setStatus,
      onSessionEnded,
    });
    return () => {
      clearTimeout(reload);
      connection.close();
    };
  }, [client, ledger, onSessionEnded]);

  return status;
}
