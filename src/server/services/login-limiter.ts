import { LOGIN_WINDOW_MS } from "../constants";

interface Window {
  count: number;
  resetAt: number;
}

/** Counts sign-in attempts per key in a fixed window. In memory, so it covers one server process. */
export class LoginLimiter {
  private readonly windows = new Map<string, Window>();

  constructor(private readonly now: () => number, private readonly windowMs = LOGIN_WINDOW_MS) {}

  /** Counts first and answers second, so parallel attempts cannot slip past the slow password check. */
  take(key: string, max: number): boolean {
    this.sweep();
    const window = this.windows.get(key) ?? { count: 0, resetAt: this.now() + this.windowMs };
    window.count += 1;
    this.windows.set(key, window);
    return window.count <= max;
  }

  clear(key: string): void {
    this.windows.delete(key);
  }

  private sweep(): void {
    for (const [key, window] of this.windows) if (window.resetAt <= this.now()) this.windows.delete(key);
  }
}
