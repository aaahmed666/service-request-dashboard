import { z } from "zod";
import { MINUTE_MS } from "@/shared/constants";
import { DEFAULT_SESSION_MINUTES, MAX_SESSION_MINUTES, SCRYPT_COST } from "./constants";

const flag = z.enum(["true", "false"]).transform((value) => value === "true");

const schema = z.object({
  SESSION_TTL_MINUTES: z.coerce.number().positive().max(MAX_SESSION_MINUTES).default(DEFAULT_SESSION_MINUTES),
  /** Turn off to keep request statuses still, for example in browser tests. Providers keep moving. */
  SIMULATE_REQUESTS: flag.default(true),
  /** Browsers accept Secure cookies on http://localhost, except Safari. */
  COOKIE_SECURE: flag.optional(),
  NODE_ENV: z.string().optional(),
});

export interface Config {
  sessionTtlMs: number;
  simulateRequests: boolean;
  secureCookies: boolean;
  /** scrypt cost. The default is OWASP's recommendation; tests lower it. */
  scryptN: number;
}

export function readConfig(env: Record<string, string | undefined>): Config {
  const parsed = schema.parse(env);
  return {
    sessionTtlMs: parsed.SESSION_TTL_MINUTES * MINUTE_MS,
    simulateRequests: parsed.SIMULATE_REQUESTS,
    secureCookies: parsed.COOKIE_SECURE ?? parsed.NODE_ENV === "production",
    scryptN: SCRYPT_COST,
  };
}
