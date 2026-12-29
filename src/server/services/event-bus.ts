import type { LiveEvent, Provider, ServiceRequest } from "@/shared/contracts";

type Listener = (event: LiveEvent) => void;

/** Tells every open live stream about a change. Services publish here after they save. */
export class EventBus {
  private readonly listeners = new Set<Listener>();
  private sequence = 0;

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  }

  requestUpdated(entity: ServiceRequest): void {
    this.send({ ...this.envelope(entity), type: "request.updated", entity });
  }

  providerUpdated(entity: Provider): void {
    this.send({ ...this.envelope(entity), type: "provider.updated", entity });
  }

  /** Also used by the simulator to deliver an old event again, as real networks do. */
  send(event: LiveEvent): void {
    for (const listener of this.listeners) listener(event);
  }

  private envelope(entity: { id: string; version: number; updatedAt: string }) {
    this.sequence += 1;
    return { id: `evt-${this.sequence}`, entityId: entity.id, version: entity.version, at: entity.updatedAt };
  }
}
