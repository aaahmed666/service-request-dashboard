interface Versioned {
  version: number;
  updatedAt: string;
}

/** The next copy of an entity. The version goes up by one here and nowhere else, so clients can order the copies. */
export function revise<T extends Versioned>(current: T, patch: Partial<NoInfer<T>>, now: number): T {
  return { ...current, ...patch, updatedAt: new Date(now).toISOString(), version: current.version + 1 };
}
