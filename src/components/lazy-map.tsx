"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import { preconnect } from "react-dom";
import { MAP_TILES_ORIGIN } from "@/shared/constants";
import { Contained } from "./crash";
import type { MapView } from "./ui/map-view";
import { LoadingState } from "./ui/states";

/** The map library is more than half of the page's JavaScript, so counts and lists do not wait for it. */
const LoadedMap = dynamic(() => import("./ui/map-view").then((module) => module.MapView), {
  ssr: false,
  loading: () => <LoadingState label="Loading map…" className="h-full" />,
});

export function LazyMap(props: ComponentProps<typeof MapView>) {
  preconnect(MAP_TILES_ORIGIN, { crossOrigin: "anonymous" });
  return <Contained title="The map stopped working"><LoadedMap {...props} /></Contained>;
}
