"use client";

import type { ErrorInfo } from "next/error";
import { CrashNotice } from "@/components/crash";

/** Inside the signed-in frame, so the account, the connection status and the way home stay. */
export default function SignedInError({ error, retry }: ErrorInfo) {
  return <CrashNotice title="This page stopped working" error={error} onRetry={retry} />;
}
