import { z } from "zod";

const flag = z.enum(["true", "false"]).transform((value) => value === "true");

const schema = z.object({
  SESSION_TTL_MINUTES: z.coerce.number().positive().max(24 * 60).default(60),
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
    sessionTtlMs: parsed.SESSION_TTL_MINUTES * 60_000,
    simulateRequests: parsed.SIMULATE_REQUESTS,
    secureCookies: parsed.COOKIE_SECURE ?? parsed.NODE_ENV === "production",
    scryptN: 2 ** 17,
  };
}
