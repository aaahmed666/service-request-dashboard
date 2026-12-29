import { expect, it } from "vitest";
import { readConfig } from "@/server/config";

it("marks cookies Secure in production, unless the setting says otherwise", () => {
  expect(readConfig({ NODE_ENV: "production" }).secureCookies).toBe(true);
  expect(readConfig({ NODE_ENV: "development" }).secureCookies).toBe(false);
  expect(readConfig({ NODE_ENV: "production", COOKIE_SECURE: "false" }).secureCookies).toBe(false);
});

it.each([{ SESSION_TTL_MINUTES: "0" }, { SESSION_TTL_MINUTES: "soon" }, { SIMULATE_REQUESTS: "yes" }])("refuses to start with %o", (env) => {
  expect(() => readConfig(env)).toThrow();
});
