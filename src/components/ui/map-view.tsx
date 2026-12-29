"use client";

import { LngLatBounds, Map as MapLibreMap, NavigationControl, setWorkerUrl, type GeoJSONSource } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { COLOR, MAP_CLOSE_ZOOM, MAP_FADED_OPACITY, MAP_FIT, MAP_MAX_PIXEL_RATIO, MAP_STYLE_URL, NO_LINE } from "@/lib/constants";
import type { MapPoint } from "@/lib/map-point";
import type { Coordinates } from "@/shared/contracts";

setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());

const position = ({ lng, lat }: Coordinates): [number, number] => [lng, lat];

const toGeoJson = (points: readonly MapPoint[], line: readonly Coordinates[]): GeoJSON.FeatureCollection => ({
  type: "FeatureCollection",
  features: [
    ...points.map(({ id, label, color, location, faded = false }): GeoJSON.Feature => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: position(location) },
      properties: { id, label, color, opacity: faded ? MAP_FADED_OPACITY : 1 },
    })),
    ...(line.length > 1 ? [{ type: "Feature" as const, geometry: { type: "LineString" as const, coordinates: line.map(position) }, properties: {} }] : []),
  ],
});

interface Props {
  points: readonly MapPoint[];
  line?: readonly Coordinates[];
  /** Moves close to this point. Without it, the map shows every point. */
  focusId?: string;
  label: string;
}

function boundsOf(points: readonly MapPoint[]): LngLatBounds {
  const bounds = new LngLatBounds();
  for (const { location } of points) bounds.extend(position(location));
  return bounds;
}

/**
 * The map is created once. New points go straight into its data source, so a moving marker never
 * rebuilds the map. Everything on the map is also written as text beside it.
 */
export function MapView({ points, line = NO_LINE, focusId, label }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const latest = useRef({ points, line });
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let instance: MapLibreMap;
    try {
      instance = new MapLibreMap({
        container: container.current!,
        style: MAP_STYLE_URL,
        bounds: boundsOf(latest.current.points),
        fitBoundsOptions: MAP_FIT,
        pixelRatio: Math.min(window.devicePixelRatio, MAP_MAX_PIXEL_RATIO),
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
      instance.addSource("points", { type: "geojson", data: toGeoJson(latest.current.points, latest.current.line) });
      instance.addLayer({
        id: "line", type: "line", source: "points", filter: ["==", ["geometry-type"], "LineString"],
        paint: { "line-color": COLOR.ink, "line-width": 2, "line-dasharray": [2, 2] },
      });
      instance.addLayer({
        id: "points", type: "circle", source: "points", filter: ["==", ["geometry-type"], "Point"],
        paint: {
          "circle-color": ["get", "color"], "circle-radius": 8, "circle-opacity": ["get", "opacity"],
          "circle-stroke-width": 2, "circle-stroke-color": COLOR.white,
        },
      });
      instance.addLayer({
        id: "labels", type: "symbol", source: "points", filter: ["==", ["geometry-type"], "Point"],
        layout: {
          "text-field": ["get", "label"], "text-font": ["Noto Sans Regular"], "text-size": 12,
          "text-offset": [0, 1.1], "text-anchor": "top",
        },
        paint: { "text-color": COLOR.ink, "text-halo-color": COLOR.white, "text-halo-width": 1.5 },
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
    latest.current = { points, line };
    void map?.getSource<GeoJSONSource>("points")?.setData(toGeoJson(points, line));
  }, [map, points, line]);

  // A provider can join the map after the first draw, and a turned phone changes its shape. Movement
  // alone leaves the camera to the user.
  const ids = points.map((point) => point.id).join();
  useEffect(() => {
    if (!map) return;
    const fit = () => {
      const focused = latest.current.points.find((point) => point.id === focusId);
      if (focused) map.easeTo({ center: position(focused.location), zoom: MAP_CLOSE_ZOOM });
      else map.fitBounds(boundsOf(latest.current.points), { ...MAP_FIT, animate: false });
    };
    fit();
    map.on("resize", fit);
    return () => void map.off("resize", fit);
  }, [map, ids, focusId]);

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
