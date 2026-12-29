interface Versioned {
  id: string;
  version: number;
}

/**
 * Remembers the newest copy of every entity seen so far, from events and from API responses.
 * Everything passes through here before it reaches the screen, so neither a late event nor a
 * slow response can replace newer data.
 */
export class EntityLedger {
  private readonly newest = new Map<string, Versioned>();
  private ignored = 0;

  /** False when the event is a duplicate or older than what is already known. */
  accept(entity: Versioned): boolean {
    const known = this.newest.get(entity.id);
    if (known && known.version >= entity.version) {
      this.ignored += 1;
      return false;
    }
    this.newest.set(entity.id, entity);
    return true;
  }

  /** Returns whichever is newer: the copy from a response, or the one already known. */
  reconcile<T extends Versioned>(entity: T): T {
    const known = this.newest.get(entity.id);
    // IDs are unique across entity types, so a known copy always has the same type.
    if (known && known.version > entity.version) return known as T;
    this.newest.set(entity.id, entity);
    return entity;
  }

  get ignoredCount(): number {
    return this.ignored;
  }

  /** For sign-out: the next session may talk to a restarted server, where versions begin again. */
  clear(): void {
    this.newest.clear();
    this.ignored = 0;
  }
}
