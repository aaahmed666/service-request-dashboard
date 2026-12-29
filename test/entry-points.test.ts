import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";
import { GET as exportCsv } from "@/app/api/requests/export/route";
import manifest from "@/app/manifest";
import { proxy } from "@/proxy";
import { CSV_HEADER } from "@/server/constants";
import { consoleSecurityLog } from "@/server/security-log";
import { revise } from "@/server/services/revise";
import { SESSION_COOKIE } from "@/shared/constants";
import { credentialsFor, httpRequest, segment, startServer } from "./helpers";

let server: Awaited<ReturnType<typeof startServer>>;
beforeEach(async () => {
  server = await startServer();
});

it("a visitor without a session cookie goes to sign-in, and one with a cookie passes", () => {
  const visit = (headers = {}) => proxy(new NextRequest("http://localhost:3400/requests/REQ-1", { headers }));
  expect(visit().headers.get("location")).toBe("http://localhost:3400/login");
  expect(visit({ cookie: `${SESSION_COOKIE}=x` }).headers.get("location")).toBeNull();
});

it("the export is a CSV file of every match, for signed-in users only", async () => {
  expect((await exportCsv(httpRequest("/api/requests/export"), segment({}))).status).toBe(401);
  const { token } = await server.container.auth.login(credentialsFor("viewer"));
  const response = await exportCsv(httpRequest("/api/requests/export?status=pending", { headers: { cookie: `${SESSION_COOKIE}=${token}` } }), segment({}));
  expect(response.headers.get("content-disposition")).toContain("requests.csv");
  const lines = (await response.text()).split("\r\n");
  expect(lines[0]).toBe(CSV_HEADER.map((name) => `"${name}"`).join(","));
  expect(lines).toHaveLength(1 + server.container.requests.list({ search: "", sort: "id", order: "asc", page: 1, pageSize: 10 }).counts.pending);
});

it("the security log marks the events that need an alert", () => {
  const print = vi.spyOn(console, "log").mockImplementation(() => {});
  consoleSecurityLog("login_blocked", { email: "a@example.com" });
  consoleSecurityLog("logout", { email: "a@example.com" });
  expect(print.mock.calls.map(([line]) => JSON.parse(line).level)).toEqual(["alert", "info"]);
  print.mockRestore();
});

it("a change raises the version by one and leaves the old copy alone", () => {
  const old = { id: "a", name: "old", version: 4, updatedAt: "" };
  expect(revise(old, { name: "new" }, 0)).toEqual({ id: "a", name: "new", version: 5, updatedAt: "1970-01-01T00:00:00.000Z" });
  expect(old.version).toBe(4);
});

it("the installed app has a name and icons for both shapes", () => {
  expect(manifest()).toMatchObject({ name: "Service requests", start_url: "/", display: "standalone" });
  expect(manifest().icons?.some((icon) => icon.purpose === "maskable")).toBe(true);
});
