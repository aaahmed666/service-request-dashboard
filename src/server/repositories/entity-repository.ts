/** In-memory table. Stored objects are replaced, never changed, so callers can keep a reference safely. */
export class EntityRepository<T extends { readonly id: string }> {
  private readonly rows: Map<string, T>;

  constructor(rows: readonly T[]) {
    this.rows = new Map(rows.map((row) => [row.id, row]));
  }

  all(): T[] {
    return [...this.rows.values()];
  }

  find(id: string): T | undefined {
    return this.rows.get(id);
  }

  save(row: T): void {
    this.rows.set(row.id, row);
  }
}
