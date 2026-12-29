import type { Metadata } from "next";
import { LoginForm } from "@/components/login-form";
import { Logo } from "@/components/ui/logo";
import { RouteBackdrop } from "@/components/ui/route-backdrop";
import { PageTitle } from "@/components/ui/text";
import { APP_NAME } from "@/shared/constants";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ expired?: string }> }) {
  const { expired } = await searchParams;
  return (
    <main className="relative isolate grid min-h-dvh place-items-center overflow-hidden p-4">
      <RouteBackdrop />
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-4 text-center">
          <Logo className="size-14" />
          <PageTitle>Sign in to {APP_NAME}</PageTitle>
        </div>
        <LoginForm expired={expired === "1"} />
      </div>
    </main>
  );
}
