"use client";

import { ErrorState } from "@/components/states";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-lg p-8">
      <ErrorState title="This page stopped working" message="Try again. If it keeps happening, reload the page." onRetry={reset} />
    </main>
  );
}
