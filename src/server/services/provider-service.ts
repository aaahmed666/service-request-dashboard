import type { Coordinates, Provider, ProviderStatus } from "@/shared/contracts";
import { DomainError } from "../errors";
import type { EntityRepository } from "../repositories/entity-repository";
import type { EventBus } from "./event-bus";

export class ProviderService {
  constructor(
    private readonly providers: EntityRepository<Provider>,
    private readonly bus: EventBus,
    private readonly now: () => number,
  ) {}

  list(): Provider[] {
    return this.providers.all();
  }

  move(id: string, location: Coordinates): void {
    this.change(id, { location });
  }

  setStatus(id: string, status: ProviderStatus): void {
    this.change(id, { status });
  }

  private change(id: string, patch: Partial<Pick<Provider, "location" | "status">>): void {
    const current = this.providers.find(id);
    if (!current) throw new DomainError("not_found", "Provider not found.");
    const next = { ...current, ...patch, updatedAt: new Date(this.now()).toISOString(), version: current.version + 1 };
    this.providers.save(next);
    this.bus.providerUpdated(next);
  }
}
