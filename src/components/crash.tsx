"use client";

import { useQueryClient } from "@tanstack/react-query";
import { catchError, type ErrorInfo } from "next/error";
import { useCrash } from "@/hooks/use-crash";
import { ErrorState } from "./ui/states";

export function CrashNotice({ title, error, onRetry }: { title: string; error: unknown; onRetry: () => void }) {
  return <ErrorState title={title} {...useCrash(error, onRetry)} />;
}

function PartCrash({ title, error, reset }: { title: string } & Pick<ErrorInfo, "error" | "reset">) {
  const client = useQueryClient();
  // Drawing the same data again would fail again, so read it first.
  return <CrashNotice title={title} error={error} onRetry={() => void client.refetchQueries({ type: "active" }).finally(reset)} />;
}

/** Keeps a crash inside the part that broke. Everything around it goes on working. */
export const Contained = catchError(({ title }: { title: string }, { error, reset }) => <PartCrash title={title} error={error} reset={reset} />);
