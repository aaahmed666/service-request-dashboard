"use client";

import type { ErrorInfo } from "next/error";
import { CrashNotice } from "@/components/crash";
import { MessagePage } from "@/components/ui/layout";

export default function ErrorPage({ error, retry }: ErrorInfo) {
  return (
    <MessagePage>
      <CrashNotice title="This page stopped working" error={error} onRetry={retry} />
    </MessagePage>
  );
}
