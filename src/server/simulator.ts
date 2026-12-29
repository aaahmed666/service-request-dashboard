import type { LiveEvent, Provider } from "@/shared/contracts";
import type { Random } from "./random";
import { AREA, customerName, randomPoint, requestId } from "./seed";
import type { EventBus } from "./services/event-bus";
import type { ProviderService } from "./services/provider-service";
import type { RequestService } from "./services/request-service";

const STEP_DEGREES = 0.0009; // about 100 m
const REPLAY_EVERY = 9;
const STATUS_EVERY = 8;
const MIN_PENDING = 6;
const MAX_REQUESTS = 300;
/** This provider loses signal for 25 of every 60 ticks, so the stale state can be seen. */
const FLAKY_PROVIDER = "PRV-6";

interface Options {
  requests: RequestService;
  providers: ProviderService;
  bus: EventBus;
  random: Random;
  changeRequests: boolean;
}

/**
 * Deterministic: the same seed and the same number of ticks give the same changes. It only calls
 * services, so whatever it announces is also what the API returns.
 */
export class Simulator {
  private tickCount = 0;
  private readonly headings = new Map<string, number>();
  private readonly history: LiveEvent[] = [];

  constructor(private readonly options: Options) {
    options.bus.subscribe((event) => {
      if (this.history.at(-1)?.id === event.id) return;
      this.history.push(event);
      if (this.history.length > 20) this.history.shift();
    });
  }

  start(intervalMs = 1000): () => void {
    const timer = setInterval(() => this.tick(), intervalMs);
    timer.unref();
    return () => clearInterval(timer);
  }

  tick(): void {
    this.tickCount += 1;
    const { providers, bus, changeRequests } = this.options;
    providers.list().forEach((provider, i) => {
      if ((this.tickCount + i) % 2 === 0 && this.hasSignal(provider)) this.move(provider);
    });
    if (changeRequests && this.tickCount % STATUS_EVERY === 0) this.advanceRequests();
    // Deliver an old event again. A correct client ignores it.
    const old = this.history[0];
    if (old && this.tickCount % REPLAY_EVERY === 0) bus.send(old);
  }

  private hasSignal(provider: Provider): boolean {
    if (provider.status === "offline") return false;
    return provider.id !== FLAKY_PROVIDER || this.tickCount % 60 < 35;
  }

  private move({ id, location }: Provider): void {
    const { random, providers } = this.options;
    const heading = (this.headings.get(id) ?? random.between(0, 2 * Math.PI)) + random.between(-0.3, 0.3);
    const lat = location.lat + STEP_DEGREES * Math.cos(heading);
    const lng = location.lng + STEP_DEGREES * Math.sin(heading);
    const inside = lat > AREA.south && lat < AREA.north && lng > AREA.west && lng < AREA.east;
    this.headings.set(id, inside ? heading : heading + Math.PI);
    providers.move(id, inside ? { lat, lng } : location);
  }

  /** Alternates between finishing the oldest accepted request and accepting the oldest pending one. */
  private advanceRequests(): void {
    const { requests, providers, random } = this.options;
    const oldest = (status: "accepted" | "pending") => requests.search({ search: "", status, sort: "createdAt", order: "asc" });

    if ((this.tickCount / STATUS_EVERY) % 2 === 1) {
      const accepted = oldest("accepted")[0];
      if (accepted) requests.complete(accepted.id);
      return;
    }
    const pending = oldest("pending");
    const free = providers.list().find((p) => p.status === "available");
    if (pending[0] && free) requests.accept(pending[0].id, free);

    const total = requests.search({ search: "", sort: "id", order: "asc" }).length;
    if (pending.length <= MIN_PENDING && total < MAX_REQUESTS) {
      requests.create({
        id: requestId(total), customer: customerName(total), pickup: randomPoint(random), destination: randomPoint(random),
      });
    }
  }
}
