"use client";

import { useLive } from "@/hooks/use-live";
import { useLogout, useSession } from "@/hooks/use-session";
import { CONNECTION_STATUS, MAIN_ID, ROLE_LABEL } from "@/lib/constants";
import { Button } from "./ui/button";
import { BrandLink } from "./ui/logo";
import { ErrorState } from "./ui/states";
import { SkipLink } from "./ui/skip-link";
import { StatusLabel } from "./ui/status";
import { Notice } from "./ui/text";

export function AppShell({ children }: { children: React.ReactNode }) {
  const connection = useLive();
  const session = useSession();
  const logout = useLogout();

  return (
    <div className="min-h-dvh">
      <SkipLink />
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
          <BrandLink />
          <span role="status" aria-label="Live connection" className="text-sm"><StatusLabel {...CONNECTION_STATUS[connection]} /></span>
          <div className="flex w-full items-center justify-between gap-5 sm:ml-auto sm:w-auto">
            <p className="text-sm leading-tight sm:text-right">
              {session.data?.user.name}
              <span className="block text-muted">{session.data && ROLE_LABEL[session.data.user.role]}</span>
            </p>
            <Button disabled={logout.isPending || logout.isSuccess} onClick={() => logout.mutate()}>Sign out</Button>
          </div>
        </div>
        {logout.error && <Notice tone="error" className="px-4 pb-3 text-center">{logout.error.message}</Notice>}
      </header>
      <main id={MAIN_ID} tabIndex={-1} className="mx-auto max-w-7xl space-y-5 px-4 py-5">
        {/* The page loads beside the account, not after it: one round trip less. The API checks the session of both. */}
        {session.isError && !session.data ? (
          <ErrorState title="Your account did not load" message={session.error.message} onRetry={() => void session.refetch()} />
        ) : (
          children
        )}
      </main>
    </div>
  );
}
