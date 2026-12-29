import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { applyEvent } from "@/lib/cache";
import { EntityLedger } from "@/lib/entity-ledger";
import { LiveConnection } from "@/lib/live-connection";
import { keys } from "@/lib/query-keys";
import type { LiveEvent, Provider, ProviderList } from "@/shared/contracts";

const provider = (version: number, lat: number): Provider => ({
  id: "PRV-1", name: "Swift Couriers", status: "available", location: { lat, lng: 31 }, updatedAt: "2027-01-04T09:00:00.000Z", version,
});
const event = (entity: Provider, id = `evt-${entity.version}`): LiveEvent =>
  ({ id, type: "provider.updated", entityId: entity.id, version: entity.version, at: entity.updatedAt, entity });

describe("events", () => {
  const client = new QueryClient();
  let ledger: EntityLedger;
  const shown = () => client.getQueryData<ProviderList>(keys.providers)!.items[0]!.location.lat;
  beforeEach(() => {
    ledger = new EntityLedger();
    client.setQueryData<ProviderList>(keys.providers, { items: [ledger.reconcile(provider(1, 30))], serverTime: provider(1, 30).updatedAt });
  });

  it("ignores a duplicate and an older event", () => {
    applyEvent(client, ledger, event(provider(3, 30.3)));
    applyEvent(client, ledger, event(provider(3, 99)));
    applyEvent(client, ledger, event(provider(2, 30.2)));
    expect(shown()).toBe(30.3);
    expect(ledger.ignoredCount).toBe(2);
  });

  it("keeps a newer event when a slow response arrives after it", () => {
    applyEvent(client, ledger, event(provider(5, 30.5)));
    expect(ledger.reconcile(provider(4, 30.4)).version).toBe(5);
    expect(ledger.reconcile(provider(6, 30.6)).version).toBe(6);
  });
});

class FakeSource extends EventTarget {
  onerror: (() => void) | null = null;
  closed = false;
  close() { this.closed = true; }
  emit(name: string, data: unknown = {}) { this.dispatchEvent(new MessageEvent(name, { data: JSON.stringify(data) })); }
}

describe("connection", () => {
  function connect(resync = vi.fn(async () => {})) {
    vi.useFakeTimers();
    const sources: FakeSource[] = [];
    const statuses: string[] = [];
    const onEvent = vi.fn();
    const onSessionEnded = vi.fn();
    const connection = new LiveConnection({
      open: () => {
        const source = new FakeSource();
        sources.push(source);
        return source as unknown as EventSource;
      },
      onEvent, resync, onSessionEnded, onStatus: (status) => void statuses.push(status),
    });
    return { sources, statuses, onEvent, resync, onSessionEnded, connection };
  }

  it("reloads from the API after every connect, and is live only after that", async () => {
    const { sources, statuses, resync } = connect();
    sources[0]!.emit("ready");
    await vi.advanceTimersByTimeAsync(0);
    expect(statuses).toEqual(["connecting", "live"]);

    sources[0]!.onerror?.();
    expect(statuses.at(-1)).toBe("reconnecting");
    await vi.advanceTimersByTimeAsync(1000);
    sources[1]!.emit("ready");
    await vi.advanceTimersByTimeAsync(0);
    expect(resync).toHaveBeenCalledTimes(2);
    expect(statuses.at(-1)).toBe("live");
  });

  it("tries again when the reload fails or the stream goes silent", async () => {
    const { sources, statuses } = connect(vi.fn().mockRejectedValueOnce(new Error("down")).mockResolvedValue(undefined));
    sources[0]!.emit("ready");
    await vi.advanceTimersByTimeAsync(0);
    expect(statuses.at(-1)).toBe("reconnecting");
    await vi.advanceTimersByTimeAsync(1000);
    sources[1]!.emit("ready");
    await vi.advanceTimersByTimeAsync(0);
    expect(statuses.at(-1)).toBe("live");
    await vi.advanceTimersByTimeAsync(25_000);
    expect(sources[1]!.closed).toBe(true);
    expect(statuses.at(-1)).toBe("reconnecting");
  });

  it("passes on valid events, drops malformed ones, and stops for good when the session ends", async () => {
    const { sources, onEvent, onSessionEnded } = connect();
    sources[0]!.emit("change", event(provider(2, 30)));
    sources[0]!.emit("change", { id: "evt-x" });
    expect(onEvent).toHaveBeenCalledTimes(1);
    sources[0]!.emit("session-ended");
    await vi.advanceTimersByTimeAsync(60_000);
    expect(onSessionEnded).toHaveBeenCalledOnce();
    expect(sources).toHaveLength(1);
  });
});
