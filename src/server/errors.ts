import type { ErrorCode } from "@/shared/contracts";

/** A refusal the caller may see. Anything else that is thrown becomes a plain 500. */
export class DomainError extends Error {
  constructor(readonly code: ErrorCode, message: string) {
    super(message);
    this.name = "DomainError";
  }
}
