import type { MetadataRoute } from "next";
import { COLOR } from "@/lib/constants";
import { APP_DESCRIPTION, APP_NAME, APP_SHORT_NAME, ROUTES } from "@/shared/constants";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_NAME,
    short_name: APP_SHORT_NAME,
    description: APP_DESCRIPTION,
    start_url: ROUTES.home,
    display: "standalone",
    background_color: COLOR.surface,
    theme_color: COLOR.white,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
