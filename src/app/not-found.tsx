import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-lg space-y-3 p-8">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <Link href="/" className="text-accent underline">Go to the dashboard</Link>
    </main>
  );
}
