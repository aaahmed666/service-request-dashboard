import type { SessionInfo } from "@/shared/contracts";

export interface Session extends SessionInfo {
  /** Hash of the cookie value. The value itself is never stored. */
  key: string;
  expiresAt: number;
}

export class SessionRepository {
  private readonly sessions = new Map<string, Session>();

  findActive(key: string, now: number): Session | null {
    const session = this.sessions.get(key);
    return session && session.expiresAt > now ? session : null;
  }

  save(session: Session): void {
    this.sessions.set(session.key, session);
  }

  delete(key: string): void {
    this.sessions.delete(key);
  }

  deleteExpired(now: number): void {
    for (const [key, session] of this.sessions) if (session.expiresAt <= now) this.sessions.delete(key);
  }
}
