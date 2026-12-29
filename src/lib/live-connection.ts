import { SECOND_MS, STREAM_EVENT } from "@/shared/constants";
import { liveEventSchema, type LiveEvent } from "@/shared/contracts";
import { MAX_RECONNECT_DELAY_MS, STREAM_SILENCE_MS } from "./constants";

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

/** Null for a message that is not a valid event. The next reload of the data covers whatever it said. */
function readEvent(text: string): LiveEvent | null {
  try {
    return liveEventSchema.parse(JSON.parse(text));
  } catch {
    return null;
  }
}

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
    source.addEventListener(STREAM_EVENT.ready, () => void this.sync(source));
    source.addEventListener(STREAM_EVENT.heartbeat, () => this.heard());
    source.addEventListener(STREAM_EVENT.change, (message) => this.receive(message));
    source.addEventListener(STREAM_EVENT.sessionEnded, () => {
      this.close();
      this.options.onSessionEnded();
    });
    source.onerror = () => this.reconnect(source);
  }

  private receive(message: MessageEvent<string>): void {
    this.heard();
    const event = readEvent(message.data);
    if (event) this.options.onEvent(event);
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
    const delay = Math.min(MAX_RECONNECT_DELAY_MS, SECOND_MS * 2 ** this.failures);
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
    this.silenceTimer = setTimeout(() => this.reconnect(this.source), STREAM_SILENCE_MS);
  }
}
