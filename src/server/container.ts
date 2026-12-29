import type { Provider, ServiceRequest } from "@/shared/contracts";
import { readConfig, type Config } from "./config";
import { SEED, TEST_USERS } from "./constants";
import { createRandom } from "./random";
import { EntityRepository } from "./repositories/entity-repository";
import { SessionRepository } from "./repositories/session-repository";
import { UserRepository } from "./repositories/user-repository";
import { consoleSecurityLog, type SecurityLog } from "./security-log";
import { seedProviders, seedRequests } from "./seed";
import { AuthService } from "./services/auth-service";
import { EventBus } from "./services/event-bus";
import { ProviderService } from "./services/provider-service";
import { RequestService } from "./services/request-service";
import { Simulator } from "./simulator";

export async function createContainer(config: Config, log: SecurityLog = consoleSecurityLog, now: () => number = Date.now) {
  const random = createRandom(SEED.random);
  const providerRows = seedProviders(random, now());
  const requestRows = seedRequests(random, providerRows, now());

  const bus = new EventBus();
  const providers = new ProviderService(new EntityRepository<Provider>(providerRows), bus, now);
  const requests = new RequestService(new EntityRepository<ServiceRequest>(requestRows), providers, bus, log, now);
  const auth = new AuthService({
    users: new UserRepository(), sessions: new SessionRepository(), log, now, ttlMs: config.sessionTtlMs, scryptN: config.scryptN,
  });
  for (const user of TEST_USERS) await auth.addUser(user);
  const simulator = new Simulator({ requests, providers, bus, random, changeRequests: config.simulateRequests });

  return { config, log, bus, providers, requests, auth, simulator };
}
export type Container = Awaited<ReturnType<typeof createContainer>>;

/** Next.js can load this module more than once, so the single instance lives on `globalThis`. */
const store = globalThis as typeof globalThis & { serviceRequestContainer?: Promise<Container> };

export function getContainer(): Promise<Container> {
  store.serviceRequestContainer ??= createContainer(readConfig(process.env)).then((container) => {
    container.simulator.start();
    return container;
  });
  return store.serviceRequestContainer;
}

export function setContainerForTests(container: Container): void {
  store.serviceRequestContainer = Promise.resolve(container);
}
