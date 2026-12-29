"use client";

import type { ErrorInfo } from "next/error";
import { CrashNotice } from "@/components/crash";
import { MessagePage } from "@/components/ui/layout";
import "./globals.css";

/** The last net, for a crash in the root layout itself. It replaces the whole document and needs no provider. */
export default function GlobalError({ error, retry }: ErrorInfo) {
  return (
    <html lang="en">
      <body>
        <MessagePage>
          <CrashNotice title="The app stopped working" error={error} onRetry={retry} />
        </MessagePage>
      </body>
    </html>
  );
}
