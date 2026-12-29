import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as logout } from "@/app/api/auth/logout/route";
import { GET as me } from "@/app/api/auth/me/route";
import { GET as events } from "@/app/api/events/route";
import { GET as providers } from "@/app/api/providers/route";
import { POST as cancel } from "@/app/api/requests/[id]/cancel/route";
import { GET as details } from "@/app/api/requests/[id]/route";
import { GET as list } from "@/app/api/requests/route";
import type { User } from "@/shared/contracts";
import { credentialsFor, firstWith, httpRequest, segment, startServer } from "./helpers";

let server: Awaited<ReturnType<typeof startServer>>;
beforeEach(async () => { server = await startServer(); });

const none = segment({});
async function signIn(role: User["role"]) {
  const response = await login(httpRequest("/api/auth/login", { method: "POST", body: JSON.stringify(credentialsFor(role)) }), none);
  const setCookie = response.headers.get("set-cookie")!;
  const { csrfToken } = await response.json();
  const cookie = setCookie.split(";")[0]!;
  return { setCookie, cookie, headers: { cookie, "x-csrf-token": csrfToken as string } };
}
const cancelRequest = (id: string, headers: Record<string, string>) =>
  cancel(httpRequest(`/api/requests/${id}/cancel`, { method: "POST", headers }), segment({ id }));
const codeOf = async (response: Response) => [response.status, (await response.json()).error.code];

describe("access", () => {
  it("answers 401 without a session on every protected route", async () => {
    const id = segment({ id: "REQ-1001" });
    const responses = await Promise.all([
      me(httpRequest("/api/auth/me"), none), logout(httpRequest("/api/auth/logout", { method: "POST" }), none),
      list(httpRequest("/api/requests"), none), details(httpRequest("/api/requests/REQ-1001"), id),
      cancelRequest("REQ-1001", {}), providers(httpRequest("/api/providers"), none), events(httpRequest("/api/events"), none),
    ]);
    expect(responses.map((r) => r.status)).toEqual(Array(7).fill(401));
  });

  it("sets a session cookie that scripts cannot read", async () => {
    expect((await signIn("admin")).setCookie).toMatch(/Secure; HttpOnly; SameSite=lax/i);
  });

  it("ends the session at sign-out", async () => {
    const { headers } = await signIn("admin");
    expect((await logout(httpRequest("/api/auth/logout", { method: "POST", headers }), none)).status).toBe(204);
    expect((await me(httpRequest("/api/auth/me", { headers }), none)).status).toBe(401);
  });
});

describe("cancel", () => {
  it("answers 200 for an admin, then 409 for the same request", async () => {
    const { headers } = await signIn("admin");
    const { id } = firstWith(server.container, "pending");
    const response = await cancelRequest(id, headers);
    expect([response.status, (await response.json()).status]).toEqual([200, "cancelled"]);
    expect(await codeOf(await cancelRequest(id, headers))).toEqual([409, "wrong_status"]);
  });

  it("answers 403 for a viewer", async () => {
    const { headers } = await signIn("viewer");
    const { id } = firstWith(server.container, "pending");
    expect(await codeOf(await cancelRequest(id, headers))).toEqual([403, "forbidden"]);
    expect(server.container.requests.get(id).status).toBe("pending");
  });

  it("answers 403 without the CSRF token or from another site", async () => {
    const { headers, cookie } = await signIn("admin");
    const { id } = firstWith(server.container, "pending");
    expect(await codeOf(await cancelRequest(id, { cookie }))).toEqual([403, "csrf_rejected"]);
    expect(await codeOf(await cancelRequest(id, { ...headers, origin: "https://evil.example" }))).toEqual([403, "csrf_rejected"]);
    expect(server.container.requests.get(id).status).toBe("pending");
  });

  it("answers 404 for an unknown request", async () => {
    const { headers } = await signIn("admin");
    expect(await codeOf(await cancelRequest("REQ-0", headers))).toEqual([404, "not_found"]);
  });
});

describe("errors", () => {
  it("names the wrong field of a bad query", async () => {
    const { headers } = await signIn("viewer");
    const response = await list(httpRequest("/api/requests?page=0", { headers }), none);
    expect(response.status).toBe(400);
    expect((await response.json()).error.message).toContain("page");
  });

  it("hides internal details of an unexpected failure", async () => {
    const { headers } = await signIn("viewer");
    vi.spyOn(server.container.requests, "list").mockImplementation(() => { throw new Error("secret detail"); });
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await list(httpRequest("/api/requests", { headers }), none);
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("secret detail");
    consoleError.mockRestore();
  });
});

describe("event stream", () => {
  it("sends changes, and says goodbye when the session has expired", async () => {
    vi.useFakeTimers();
    try {
      const { headers } = await signIn("viewer");
      const response = await events(httpRequest("/api/events", { headers }), none);
      const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
      expect((await reader.read()).value).toContain("event: ready");
      server.container.simulator.tick();
      expect((await reader.read()).value).toContain('"type":"provider.updated"');

      await reader.cancel();
      const second = (await events(httpRequest("/api/events", { headers }), none)).body!.pipeThrough(new TextDecoderStream()).getReader();
      await second.read();
      server.clock.now += 60_000;
      await vi.advanceTimersByTimeAsync(10_000);
      expect((await second.read()).value).toContain("event: session-ended");
      expect((await second.read()).done).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
