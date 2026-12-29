import type { Metadata } from "next";
import { Suspense } from "react";
import { LiveOperations } from "@/components/live-operations";
import { RequestsPanel } from "@/components/requests-panel";
import { PageTitle } from "@/components/ui/text";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <>
      <PageTitle className="lg:sr-only">Dashboard</PageTitle>
      {/* The panel reads its filters from the URL, which is only known in the browser. */}
      <Suspense>
        <RequestsPanel>
          <LiveOperations />
        </RequestsPanel>
      </Suspense>
    </>
  );
}
