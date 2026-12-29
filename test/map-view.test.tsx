// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MapView } from "@/components/ui/map-view";
import { PROVIDER_STATUS } from "@/lib/constants";
import { providerPoint } from "@/lib/map-point";

const fake = vi.hoisted(() => ({ broken: false, maps: [] as { on: Record<string, () => void>; setData: ReturnType<typeof vi.fn>; easeTo: ReturnType<typeof vi.fn>; fitBounds: ReturnType<typeof vi.fn>; remove: ReturnType<typeof vi.fn> }[] }));
vi.mock("maplibre-gl", () => ({
  setWorkerUrl: () => {},
  NavigationControl: class {},
  LngLatBounds: class { extend() {} },
  Map: class {
    handlers: Record<string, () => void> = {};
    setData = vi.fn();
    easeTo = vi.fn();
    fitBounds = vi.fn();
    remove = vi.fn();
    constructor() {
      if (fake.broken) throw new Error("no WebGL");
      fake.maps.push({ on: this.handlers, setData: this.setData, easeTo: this.easeTo, fitBounds: this.fitBounds, remove: this.remove });
    }
    on(name: string, handler: () => void) { this.handlers[name] = handler; }
    off() {}
    addControl() {}
    addSource() {}
    addLayer() {}
    getSource() { return { setData: this.setData }; }
  },
}));

const provider = { id: "PRV-1", name: "Nile", status: "busy" as const, location: { lat: 30, lng: 31 }, updatedAt: "", version: 1, stale: true };
const point = providerPoint(provider);

beforeEach(() => {
  fake.broken = false;
  fake.maps.length = 0;
});
afterEach(cleanup);

it("a provider becomes a point in the colour of its status, faded when its position is old", () => {
  expect(point).toEqual({ id: "PRV-1", label: "Nile", color: PROVIDER_STATUS.busy.color, location: { lat: 30, lng: 31 }, faded: true });
});

it("moves a marker without building the map again, and removes the map at the end", () => {
  const view = render(<MapView label="Map" points={[point]} />);
  act(() => fake.maps[0]!.on.load!());
  view.rerender(<MapView label="Map" points={[{ ...point, location: { lat: 30.5, lng: 31.5 } }]} />);
  expect(fake.maps).toHaveLength(1);
  const [data] = fake.maps[0]!.setData.mock.lastCall!;
  expect(data.features[0].geometry.coordinates).toEqual([31.5, 30.5]);
  view.unmount();
  expect(fake.maps[0]!.remove).toHaveBeenCalledTimes(1);
});

it("goes to the chosen point, and back to all of them", () => {
  const view = render(<MapView label="Map" points={[point]} focusId="PRV-1" />);
  act(() => fake.maps[0]!.on.load!());
  expect(fake.maps[0]!.easeTo).toHaveBeenCalledWith(expect.objectContaining({ center: [31, 30] }));
  view.rerender(<MapView label="Map" points={[point]} />);
  expect(fake.maps[0]!.fitBounds).toHaveBeenCalled();
});

it("explains itself when the tiles do not load, or when the browser cannot draw a map", async () => {
  render(<MapView label="Map" points={[point]} />);
  act(() => fake.maps[0]!.on.error!());
  expect(screen.getByRole("status").textContent).toContain("The map could not load");
  cleanup();
  fake.broken = true;
  render(<MapView label="Map" points={[point]} />);
  expect((await screen.findByRole("status")).textContent).toContain("The map could not load");
});
