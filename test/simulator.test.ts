import { expect, it } from "vitest";
import type { LiveEvent } from "@/shared/contracts";
import { query, startServer } from "./helpers";

async function run(ticks: number) {
  const { container } = await startServer();
  const events: LiveEvent[] = [];
  container.bus.subscribe((event) => events.push(event));
  for (let i = 0; i < ticks; i += 1) container.simulator.tick();
  return { container, events };
}

it("gives the same events on every run", async () => {
  expect((await run(60)).events).toEqual((await run(60)).events);
});

it("announces exactly what the API returns", async () => {
  const { container, events } = await run(400);
  const newest = new Map<string, LiveEvent["entity"]>();
  for (const { entity } of events) if (entity.version > (newest.get(entity.id)?.version ?? 0)) newest.set(entity.id, entity);
  for (const provider of container.providers.list()) if (newest.has(provider.id)) expect(newest.get(provider.id)).toEqual(provider);
  for (const request of container.requests.search(query())) if (newest.has(request.id)) expect(newest.get(request.id)).toEqual(request);
});

it("repeats old events, and keeps some requests waiting", async () => {
  const { container, events } = await run(400);
  expect(new Set(events.map((event) => event.id)).size).toBeLessThan(events.length);
  expect(container.requests.list(query()).counts.pending).toBeGreaterThan(0);
});
