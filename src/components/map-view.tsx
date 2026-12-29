"use client";

import { LngLatBounds, Map as MapLibreMap, NavigationControl, setWorkerUrl, type GeoJSONSource } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import type { Coordinates } from "@/shared/contracts";

setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());

export interface MapPoint {
  id: string;
  label: string;
  color: string;
  location: Coordinates;
  faded?: boolean;
}

const FIT = { padding: 60, maxZoom: 14 };

const toGeoJson = (points: readonly MapPoint[]): GeoJSON.FeatureCollection => ({
  type: "FeatureCollection",
  features: points.map(({ id, label, color, location, faded = false }) => ({
    type: "Feature",
    geometry: { type: "Point", coordinates: [location.lng, location.lat] },
    properties: { id, label, color, opacity: faded ? 0.45 : 1 },
  })),
});

function boundsOf(points: readonly MapPoint[]): LngLatBounds {
  const bounds = new LngLatBounds();
  for (const { location } of points) bounds.extend([location.lng, location.lat]);
  return bounds;
}

/**
 * The map is created once. New points go straight into its data source, so a moving marker never
 * rebuilds the map. Everything on the map is also written as text beside it.
 */
export function MapView({ points, label }: { points: readonly MapPoint[]; label: string }) {
  const container = useRef<HTMLDivElement>(null);
  const latest = useRef(points);
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let instance: MapLibreMap;
    try {
      instance = new MapLibreMap({
        container: container.current!,
        style: "https://tiles.openfreemap.org/styles/positron",
        bounds: boundsOf(latest.current),
        fitBoundsOptions: FIT,
        cooperativeGestures: true, // the page keeps scrolling when the pointer is over the map
      });
    } catch {
      // No WebGL in this browser. Report it after the effect has finished.
      const timer = setTimeout(() => setFailed(true));
      return () => clearTimeout(timer);
    }
    let loaded = false;
    instance.addControl(new NavigationControl({ showCompass: false }), "top-right");
    instance.on("error", () => {
      if (!loaded) setFailed(true);
    });
    instance.on("load", () => {
      loaded = true;
      instance.addSource("points", { type: "geojson", data: toGeoJson(latest.current) });
      instance.addLayer({
        id: "points", type: "circle", source: "points",
        paint: {
          "circle-color": ["get", "color"], "circle-radius": 8, "circle-opacity": ["get", "opacity"],
          "circle-stroke-width": 2, "circle-stroke-color": "#ffffff",
        },
      });
      instance.addLayer({
        id: "labels", type: "symbol", source: "points",
        layout: {
          "text-field": ["get", "label"], "text-font": ["Noto Sans Regular"], "text-size": 12,
          "text-offset": [0, 1.1], "text-anchor": "top",
        },
        paint: { "text-color": "#14213a", "text-halo-color": "#ffffff", "text-halo-width": 1.5 },
      });
      setFailed(false);
      setMap(instance);
    });
    return () => {
      setMap(null);
      instance.remove();
    };
  }, []);

  useEffect(() => {
    latest.current = points;
    void map?.getSource<GeoJSONSource>("points")?.setData(toGeoJson(points));
  }, [map, points]);

  // A provider can join the map after the first draw. Movement alone leaves the camera to the user.
  const ids = points.map((point) => point.id).join();
  useEffect(() => {
    map?.fitBounds(boundsOf(latest.current), { ...FIT, animate: false });
  }, [map, ids]);

  return (
    <div className="relative h-full w-full">
      <div ref={container} role="region" aria-label={label} data-ready={map !== null} className="h-full w-full" />
      {failed && (
        <p role="status" className="absolute inset-0 grid place-items-center bg-surface p-6 text-center text-sm">
          The map could not load. The positions are still listed as text on this page.
        </p>
      )}
    </div>
  );
}
