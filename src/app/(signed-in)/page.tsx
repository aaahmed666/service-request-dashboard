import type { Metadata } from "next";
import { Suspense } from "react";
import { LiveOperations } from "@/components/live-operations";
import { RequestsPanel } from "@/components/requests-panel";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      {/* The panel reads its filters from the URL, which is only known in the browser. */}
      <Suspense>
        <RequestsPanel>
          <LiveOperations />
        </RequestsPanel>
      </Suspense>
    </>
  );
}
