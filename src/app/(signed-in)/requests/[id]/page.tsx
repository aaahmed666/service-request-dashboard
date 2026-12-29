import type { Metadata } from "next";
import { RequestDetails } from "@/components/request-details";

export const metadata: Metadata = { title: "Request details" };

export default async function RequestPage({ params }: { params: Promise<{ id: string }> }) {
  return <RequestDetails id={decodeURIComponent((await params).id)} />;
}
