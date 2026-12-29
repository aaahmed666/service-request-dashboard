import { liveEventSchema, type LiveEvent } from "@/shared/contracts";

/** `live` means the stream is open and the data was reloaded after it opened. */
export type ConnectionStatus = "connecting" | "live" | "reconnecting";

interface Options {
  open: () => EventSource;
  onEvent: (event: LiveEvent) => void;
  /** Reloads everything from the API. Rejects when that fails. */
  resync: () => Promise<void>;
  onStatus: (status: ConnectionStatus) => void;
  onSessionEnded: () => void;
}

const MAX_DELAY_MS = 10_000;
/** The server sends a heartbeat every 10 seconds. Two missed ones mean the stream is dead. */
const SILENCE_MS = 25_000;

/**
 * Owns the event stream. Events sent while the client was away are lost, so after every connect
 * the data is loaded again. The stream opens before that load, so nothing falls between the two.
 */
export class LiveConnection {
  private source: EventSource | null = null;
  private retryTimer?: ReturnType<typeof setTimeout>;
  private silenceTimer?: ReturnType<typeof setTimeout>;
  private failures = 0;
  private closed = false;

  constructor(private readonly options: Options) {
    options.onStatus("connecting");
    this.connect();
  }

  close(): void {
    this.closed = true;
    this.drop();
    clearTimeout(this.retryTimer);
  }

  private connect(): void {
    const source = this.options.open();
    this.source = source;
    this.heard();
    source.addEventListener("ready", () => void this.sync(source));
    source.addEventListener("heartbeat", () => this.heard());
    source.addEventListener("change", (message) => this.receive(message));
    source.addEventListener("session-ended", () => {
      this.close();
      this.options.onSessionEnded();
    });
    source.onerror = () => this.reconnect(source);
  }

  private receive(message: MessageEvent<string>): void {
    this.heard();
    const event = liveEventSchema.safeParse(JSON.parse(message.data));
    if (event.success) this.options.onEvent(event.data);
  }

  private async sync(source: EventSource): Promise<void> {
    try {
      await this.options.resync();
    } catch {
      return this.reconnect(source);
    }
    if (this.source !== source) return;
    this.failures = 0;
    this.options.onStatus("live");
  }

  /** EventSource has its own retry, but it gives up on error responses. One explicit path is easier to follow. */
  private reconnect(source: EventSource | null): void {
    if (this.closed || this.source !== source) return;
    this.drop();
    this.options.onStatus("reconnecting");
    const delay = Math.min(MAX_DELAY_MS, 1000 * 2 ** this.failures);
    this.failures += 1;
    this.retryTimer = setTimeout(() => this.connect(), delay);
  }

  private drop(): void {
    clearTimeout(this.silenceTimer);
    this.source?.close();
    this.source = null;
  }

  private heard(): void {
    clearTimeout(this.silenceTimer);
    this.silenceTimer = setTimeout(() => this.reconnect(this.source), SILENCE_MS);
  }
}
