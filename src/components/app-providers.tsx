"use client";

import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useState } from "react";
import { ApiError } from "@/lib/api";
import { EntityLedger } from "@/lib/entity-ledger";

interface AppContextValue {
  ledger: EntityLedger;
  onSessionEnded: () => void;
}
const AppContext = createContext<AppContextValue | null>(null);

function useAppContext(): AppContextValue {
  const value = useContext(AppContext);
  if (!value) throw new Error("AppProviders is missing");
  return value;
}
export const useLedger = () => useAppContext().ledger;
export const useSessionEnded = () => useAppContext().onSessionEnded;

/** Retrying cannot fix a refusal, only a missing or broken answer. */
const shouldRetry = (count: number, error: Error) =>
  count < 1 && !(error instanceof ApiError && error.status >= 400 && error.status < 500);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ledger] = useState(() => new EntityLedger());
  const onSessionEnded = useCallback(() => router.replace("/login?expired=1"), [router]);

  const [client] = useState(() => {
    // Wrong credentials are also a 401, so the code decides.
    const onError = (error: Error) => {
      if (error instanceof ApiError && error.code === "unauthenticated") onSessionEnded();
    };
    return new QueryClient({
      queryCache: new QueryCache({ onError }),
      mutationCache: new MutationCache({ onError }),
      defaultOptions: { queries: { retry: shouldRetry, staleTime: 30_000 } },
    });
  });

  return (
    <AppContext value={{ ledger, onSessionEnded }}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </AppContext>
  );
}
