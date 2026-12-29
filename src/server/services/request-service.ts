import {
  REQUEST_STATUSES,
  type Coordinates, type ListQuery, type Provider, type RequestPage, type RequestStatus, type ServiceRequest,
  type SortField, type User,
} from "@/shared/contracts";
import { DomainError } from "../errors";
import type { EntityRepository } from "../repositories/entity-repository";
import type { SecurityLog } from "../security-log";
import type { EventBus } from "./event-bus";
import type { ProviderService } from "./provider-service";

type Filter = Pick<ListQuery, "search" | "status" | "sort" | "order">;

const sortValue = (request: ServiceRequest, field: SortField): string =>
  field === "provider" ? (request.provider?.name ?? "") : request[field];

export class RequestService {
  constructor(
    private readonly requests: EntityRepository<ServiceRequest>,
    private readonly providers: ProviderService,
    private readonly bus: EventBus,
    private readonly log: SecurityLog,
    private readonly now: () => number,
  ) {}

  list(query: ListQuery): RequestPage {
    const matches = this.search(query);
    const pageCount = Math.max(1, Math.ceil(matches.length / query.pageSize));
    // Live changes can shrink a filtered list, so a page past the end becomes the last page.
    const page = Math.min(query.page, pageCount);
    const start = (page - 1) * query.pageSize;
    return {
      items: matches.slice(start, start + query.pageSize),
      page, pageSize: query.pageSize, pageCount, total: matches.length, counts: this.counts(),
    };
  }

  search({ search, status, sort, order }: Filter): ServiceRequest[] {
    const text = search.toLowerCase();
    const direction = order === "asc" ? 1 : -1;
    return this.requests
      .all()
      .filter((r) => !status || r.status === status)
      .filter((r) => !text || [r.id, r.customer, r.provider?.name ?? ""].some((v) => v.toLowerCase().includes(text)))
      // The ID breaks ties, so a row never appears on two pages.
      .sort((a, b) => direction * (sortValue(a, sort).localeCompare(sortValue(b, sort)) || a.id.localeCompare(b.id)));
  }

  get(id: string): ServiceRequest {
    const request = this.requests.find(id);
    if (!request) throw new DomainError("not_found", "Request not found.");
    return request;
  }

  /** The only status change a person can make. The checks and the save run without a pause, so two cancels cannot both win. */
  cancel(id: string, user: User): ServiceRequest {
    if (user.role !== "admin") {
      this.log("permission_denied", { email: user.email, action: "cancel", request: id });
      throw new DomainError("forbidden", "Only an Operations Admin can cancel a request.");
    }
    const cancelled = this.change(id, "pending", { status: "cancelled" });
    this.log("request_cancelled", { email: user.email, request: id });
    return cancelled;
  }

  accept(id: string, provider: Provider): void {
    this.change(id, "pending", { status: "accepted", provider: { id: provider.id, name: provider.name } });
    this.providers.setStatus(provider.id, "busy");
  }

  complete(id: string): void {
    const { provider } = this.change(id, "accepted", { status: "completed" });
    if (provider) this.providers.setStatus(provider.id, "available");
  }

  create(input: { id: string; customer: string; pickup: Coordinates; destination: Coordinates }): void {
    const at = new Date(this.now()).toISOString();
    const request: ServiceRequest = {
      ...input, status: "pending", provider: null, createdAt: at, updatedAt: at, version: 1,
    };
    this.requests.save(request);
    this.bus.requestUpdated(request);
  }

  private change(id: string, from: RequestStatus, patch: Partial<ServiceRequest>): ServiceRequest {
    const current = this.get(id);
    if (current.status !== from) throw new DomainError("wrong_status", `This request is already ${current.status}.`);
    const next = { ...current, ...patch, updatedAt: new Date(this.now()).toISOString(), version: current.version + 1 };
    this.requests.save(next);
    this.bus.requestUpdated(next);
    return next;
  }

  private counts(): RequestPage["counts"] {
    const all = this.requests.all();
    const count = (status: RequestStatus) => all.filter((r) => r.status === status).length;
    return Object.fromEntries(REQUEST_STATUSES.map((s) => [s, count(s)])) as RequestPage["counts"];
  }
}
