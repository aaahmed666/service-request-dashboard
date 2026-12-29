// @vitest-environment jsdom
import { existsSync } from "node:fs";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Contained, CrashNotice } from "@/components/crash";
import { api, ApiError } from "@/lib/api";
import { isOldBuild, reloadOnce } from "@/lib/old-build";

beforeEach(() => {
  window.sessionStorage.clear();
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("a part that breaks", () => {
  it("stays alone, hides what was thrown, and comes back on Try again", async () => {
    let broken = true;
    const Part = () => {
      if (broken) throw new Error("secret detail");
      return <p>Working</p>;
    };
    render(
      <QueryClientProvider client={new QueryClient()}>
        <h1>Dashboard</h1>
        <Contained title="The list stopped working"><Part /></Contained>
      </QueryClientProvider>,
    );
    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain("The list stopped working");
    expect(document.body.textContent).not.toContain("secret detail");
    broken = false;
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Working")).toBeTruthy();
  });

  it("copes with something thrown that is not an Error", () => {
    render(<CrashNotice title="Stopped" error={undefined} onRetry={() => {}} />);
    expect(screen.getByRole("alert")).toBeTruthy();
  });
});

describe("a tab from before a release", () => {
  it.each(["Loading chunk 12 failed", "Failed to load chunk /_next/static/a.js", "Importing a module script failed."])("recognises: %s", (message) =>
    expect(isOldBuild(new Error(message))).toBe(true));
  it("does not mistake an ordinary fault for one", () => expect(isOldBuild(new TypeError("x is null"))).toBe(false));

  it("reloads once, and then leaves it to the person", () => {
    const reload = vi.fn();
    expect([reloadOnce(reload), reloadOnce(reload)]).toEqual([true, false]);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("does not reload without a connection", () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    expect(reloadOnce(vi.fn())).toBe(false);
  });
});

it.each([["{}"], ["null"], ["<html>gateway</html>"], [""]])("an answer that is not what the API promised is an ordinary error: %s", async (body) => {
  vi.stubGlobal("fetch", async () => new Response(body));
  const error = await api.providers().catch((reason: unknown) => reason);
  expect(error).toBeInstanceOf(ApiError);
  expect((error as ApiError).message).toMatch(/cannot read/);
});

it("every level of pages has a net", () => {
  const files = ["global-error.tsx", "error.tsx", "not-found.tsx", "(signed-in)/error.tsx"];
  expect(files.filter((file) => !existsSync(`src/app/${file}`))).toEqual([]);
});
