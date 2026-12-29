import Link from "next/link";
import { COLOR } from "@/lib/constants";
import { APP_NAME, ROUTES } from "@/shared/constants";

/** The app icon: a route from pickup to destination. The same drawing as src/app/icon.svg. */
export function Logo({ className = "size-7" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 512 512" className={`shrink-0 ${className}`}>
      <rect width="512" height="512" rx="112" fill={COLOR.ink} />
      <path d="M172 340 340 172" stroke={COLOR.white} strokeWidth="28" strokeLinecap="round" strokeDasharray="4 55" />
      <circle cx="160" cy="352" r="50" fill={COLOR.sun} />
      <circle cx="352" cy="160" r="50" fill={COLOR.white} />
    </svg>
  );
}

/** The logo and the name, which always lead home. */
export const BrandLink = () => (
  <Link href={ROUTES.home} className="flex items-center gap-2.5 text-lg font-semibold"><Logo /> {APP_NAME}</Link>
);
