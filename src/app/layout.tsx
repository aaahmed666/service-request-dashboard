import "@fontsource-variable/instrument-sans";
import type { Metadata, Viewport } from "next";
import { AppProviders } from "@/components/app-providers";
import { ServiceWorker } from "@/components/service-worker";
import { COLOR } from "@/lib/constants";
import { APP_DESCRIPTION, APP_NAME } from "@/shared/constants";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s | ${APP_NAME}` },
  description: APP_DESCRIPTION,
  robots: { index: false, follow: false }, // an internal tool has no place in search results
};

export const viewport: Viewport = { themeColor: COLOR.white };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ServiceWorker />
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
