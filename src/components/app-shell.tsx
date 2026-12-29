"use client";

import Link from "next/link";
import { useLive } from "@/hooks/use-live";
import { useLogout, useSession } from "@/hooks/use-session";
import type { ConnectionStatus } from "@/lib/live-connection";
import { ErrorState, LoadingState } from "./states";
import { Button, StatusLabel } from "./ui";

const CONNECTION: Record<ConnectionStatus, { label: string; color: string }> = {
  connecting: { label: "Connecting", color: "#667085" },
  live: { label: "Live", color: "#0b7a53" },
  reconnecting: { label: "Reconnecting", color: "#a15c07" },
};
const ROLE = { admin: "Operations Admin", viewer: "Read-only Viewer" };

export function AppShell({ children }: { children: React.ReactNode }) {
  const connection = useLive();
  const session = useSession();
  const logout = useLogout();

  return (
    <div className="min-h-dvh">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
          <Link href="/" className="text-lg font-semibold">Service requests</Link>
          <span role="status" aria-label="Live connection" className="text-sm"><StatusLabel {...CONNECTION[connection]} /></span>
          <div className="flex w-full items-center justify-between gap-5 sm:ml-auto sm:w-auto">
            <p className="text-sm leading-tight sm:text-right">
              {session.data?.user.name}
              <span className="block text-muted">{session.data && ROLE[session.data.user.role]}</span>
            </p>
            <Button disabled={logout.isPending || logout.isSuccess} onClick={() => logout.mutate()}>Sign out</Button>
          </div>
        </div>
        {logout.error && <p role="alert" className="px-4 pb-3 text-center text-sm text-danger">{logout.error.message}</p>}
      </header>
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6">
        {session.isPending ? (
          <LoadingState label="Loading your account…" />
        ) : session.isError && !session.data ? (
          <ErrorState title="Your account did not load" message={session.error.message} onRetry={() => void session.refetch()} />
        ) : (
          children
        )}
      </main>
    </div>
  );
}
