// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import NotFound from "@/app/not-found";
import SignedInError from "@/app/(signed-in)/error";
import ErrorPage from "@/app/error";
import { AppProviders } from "@/components/app-providers";
import { AppShell } from "@/components/app-shell";
import { LiveOperations } from "@/components/live-operations";
import { LoginForm } from "@/components/login-form";
import { RequestDetails } from "@/components/request-details";
import type { MapPoint } from "@/lib/map-point";
import type { Provider, ServiceRequest, SessionInfo, User } from "@/shared/contracts";

const navigation = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => {
  const router = { replace: navigation.replace };
  return { useRouter: () => router };
});
// The map has its own test. Here it only shows which points it was given.
vi.mock("@/components/lazy-map", () => ({
  LazyMap: ({ points, focusId }: { points: MapPoint[]; focusId?: string }) => <p data-testid="map">{points.map((p) => p.label).join()}|{focusId}</p>,
}));

class FakeEventSource extends EventTarget {
  static last: FakeEventSource;
  onerror: (() => void) | null = null;
  constructor() {
    super();
    FakeEventSource.last = this;
  }
  close() {}
}

const at = "2027-01-04T09:00:00.000Z";
const place = { lat: 30, lng: 31 };
const request = (patch: Partial<ServiceRequest> = {}): ServiceRequest => ({
  id: "REQ-1", customer: "Mona Hassan", status: "pending", provider: null, pickup: place, destination: place,
  createdAt: at, updatedAt: at, version: 1, ...patch,
});
const provider = (patch: Partial<Provider> = {}): Provider => ({ id: "PRV-1", name: "Nile Transport", status: "busy", location: place, updatedAt: at, version: 1, ...patch });
const session = (role: User["role"]): SessionInfo => ({ user: { email: "a@example.com", name: "Amira", role }, csrfToken: "token" });
const refuse = (status: number, code: string, message: string) => () => Response.json({ error: { code, message } }, { status });

let answers: Record<string, () => Response>;
const calls: { path: string; init?: RequestInit }[] = [];
const show = (screenToShow: React.ReactNode) => render(<AppProviders>{screenToShow}</AppProviders>);

beforeEach(() => {
  calls.length = 0;
  navigation.replace.mockReset();
  answers = {
    "/api/auth/me": () => Response.json(session("admin")),
    "/api/providers": () => Response.json({ items: [provider()], serverTime: at }),
    "/api/requests/REQ-1": () => Response.json(request()),
  };
  vi.stubGlobal("EventSource", FakeEventSource);
  vi.stubGlobal("fetch", async (path: string, init?: RequestInit) => {
    calls.push({ path, init });
    return (answers[path] ?? refuse(404, "not_found", "Request not found."))();
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("sign in", () => {
  const signIn = async () => {
    await userEvent.type(screen.getByLabelText("Email"), "a@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "secret");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
  };

  it("sends the form once and opens the dashboard", async () => {
    answers["/api/auth/login"] = () => Response.json(session("admin"));
    show(<LoginForm expired={false} />);
    await signIn();
    await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith("/"));
    expect(JSON.parse(String(calls[0]!.init?.body))).toEqual({ email: "a@example.com", password: "secret" });
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Signing in…" }).disabled).toBe(true);
  });

  it("says why the session ended, and then why a sign-in failed", async () => {
    answers["/api/auth/login"] = refuse(401, "invalid_credentials", "That email and password do not match.");
    show(<LoginForm expired />);
    expect(screen.getByRole("status").textContent).toContain("Your session ended");
    await signIn();
    expect((await screen.findByRole("alert")).textContent).toContain("do not match");
    expect(screen.queryByRole("status")).toBeNull();
    expect(navigation.replace).not.toHaveBeenCalled();
  });
});

describe("the signed-in frame", () => {
  it("shows who is signed in and follows the live connection", async () => {
    show(<AppShell>Content</AppShell>);
    const live = screen.getByRole("status", { name: "Live connection" });
    expect(live.textContent).toBe("Connecting");
    expect(await screen.findByText("Operations Admin")).toBeTruthy();
    FakeEventSource.last.dispatchEvent(new Event("ready"));
    await waitFor(() => expect(live.textContent).toBe("Live"));
    FakeEventSource.last.onerror?.();
    await waitFor(() => expect(live.textContent).toBe("Reconnecting"));
    expect(screen.getByRole("link", { name: "Skip to content" }).getAttribute("href")).toBe(`#${screen.getByRole("main").id}`);
  });

  it("goes to sign-in when the server ends the session", async () => {
    show(<AppShell>Content</AppShell>);
    FakeEventSource.last.dispatchEvent(new Event("session-ended"));
    await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith("/login?expired=1"));
  });

  it("signs out, also when the session was already gone, and shows any other failure", async () => {
    answers["/api/auth/logout"] = refuse(500, "internal", "Something went wrong on the server.");
    show(<AppShell>Content</AppShell>);
    await userEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Something went wrong");
    answers["/api/auth/logout"] = refuse(401, "unauthenticated", "Sign in to continue.");
    await userEvent.click(screen.getByRole("button", { name: "Sign out" }));
    await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith("/login"));
  });

  it("offers a retry when the account does not load", async () => {
    answers["/api/auth/me"] = refuse(400, "invalid_request", "No account.");
    show(<AppShell>Content</AppShell>);
    expect(await screen.findByText("Your account did not load")).toBeTruthy();
    answers["/api/auth/me"] = () => Response.json(session("viewer"));
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Content")).toBeTruthy();
  });
});

describe("providers", () => {
  it("lists each one as text, marks an old position, and moves the map on a click", async () => {
    answers["/api/providers"] = () => Response.json({
      items: [provider(), provider({ id: "PRV-2", name: "Delta Movers", updatedAt: "2027-01-04T08:00:00.000Z" })], serverTime: at,
    });
    show(<LiveOperations />);
    const nile = await screen.findByRole("button", { name: /Nile Transport/ });
    expect(nile.textContent).not.toContain("Stale");
    expect(screen.getByRole("button", { name: /Delta Movers/ }).textContent).toContain("Stale, 1h ago");
    await userEvent.click(nile);
    expect(screen.getByTestId("map").textContent).toBe("Nile Transport,Delta Movers|PRV-1");
    await userEvent.click(nile);
    expect(screen.getByTestId("map").textContent).toBe("Nile Transport,Delta Movers|");
  });

  it("explains an empty list and a failed one", async () => {
    answers["/api/providers"] = () => Response.json({ items: [], serverTime: at });
    show(<LiveOperations />);
    expect(await screen.findByText("No providers yet")).toBeTruthy();
    cleanup();
    answers["/api/providers"] = refuse(400, "invalid_request", "Not now.");
    show(<LiveOperations />);
    expect((await screen.findByRole("alert")).textContent).toContain("Providers did not load");
  });
});

describe("one request", () => {
  it("follows the provider on the map only while the request is accepted", async () => {
    const assigned = { id: "PRV-1", name: "Nile Transport" };
    answers["/api/requests/REQ-1"] = () => Response.json(request({ status: "accepted", provider: assigned }));
    show(<RequestDetails id="REQ-1" />);
    expect(await screen.findByText("Provider location")).toBeTruthy();
    expect(screen.getByTestId("map").textContent).toContain("Pickup,Destination,Nile Transport");
    cleanup();
    answers["/api/requests/REQ-1"] = () => Response.json(request({ status: "completed", provider: assigned }));
    show(<RequestDetails id="REQ-1" />);
    expect(await screen.findByRole("heading", { name: "REQ-1" })).toBeTruthy();
    expect(screen.getByTestId("map").textContent).toBe("Pickup,Destination|");
  });

  it("explains an unknown request, without a useless retry", async () => {
    show(<RequestDetails id="REQ-9" />);
    expect(await screen.findByText("There is no request REQ-9")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("offers a retry when it does not load", async () => {
    answers["/api/requests/REQ-1"] = refuse(400, "invalid_request", "Not now.");
    show(<RequestDetails id="REQ-1" />);
    expect(await screen.findByText("This request did not load")).toBeTruthy();
    answers["/api/requests/REQ-1"] = () => Response.json(request());
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "REQ-1" })).toBeTruthy();
  });
});

describe("cancelling", () => {
  const open = async () => {
    show(<RequestDetails id="REQ-1" />);
    await userEvent.click(await screen.findByRole("button", { name: "Cancel request" }));
    return within(screen.getByRole("dialog", { name: "Cancel REQ-1?" }));
  };

  it("shows Cancelled only after the server accepts it, and sends the CSRF token", async () => {
    answers["/api/requests/REQ-1/cancel"] = () => Response.json(request({ status: "cancelled", version: 2 }));
    const dialog = await open();
    expect(calls.some(({ path }) => path.endsWith("/cancel"))).toBe(false);
    await userEvent.click(dialog.getByRole("button", { name: "Yes, cancel it" }));
    expect(await screen.findByText("Request cancelled.")).toBeTruthy();
    const sent = calls.find(({ path }) => path.endsWith("/cancel"))!;
    expect(new Headers(sent.init?.headers).get("x-csrf-token")).toBe("token");
  });

  it("explains that someone else was faster", async () => {
    answers["/api/requests/REQ-1/cancel"] = refuse(409, "wrong_status", "This request is already accepted.");
    await userEvent.click((await open()).getByRole("button", { name: "Yes, cancel it" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Not cancelled. This request is already accepted.");
  });

  it("keeps the dialog open after a failure, so it can be tried again", async () => {
    answers["/api/requests/REQ-1/cancel"] = refuse(500, "internal", "Something went wrong on the server.");
    const dialog = await open();
    await userEvent.click(dialog.getByRole("button", { name: "Yes, cancel it" }));
    expect(await dialog.findByRole("button", { name: "Try again" })).toBeTruthy();
    await userEvent.click(dialog.getByRole("button", { name: "Keep request" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("tells a viewer who can do it, and shows no button", async () => {
    answers["/api/auth/me"] = () => Response.json(session("viewer"));
    show(<RequestDetails id="REQ-1" />);
    expect(await screen.findByText("Only an Operations Admin can cancel this request.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Cancel request" })).toBeNull();
  });
});

it("the crash pages and the missing page always offer a way on", async () => {
  const retry = vi.fn();
  const props = { error: new Error("secret detail"), retry, reset: vi.fn() };
  render(<><ErrorPage {...props} /><SignedInError {...props} /><NotFound /></>);
  for (const button of screen.getAllByRole("button", { name: "Try again" })) await userEvent.click(button);
  expect(retry).toHaveBeenCalledTimes(2);
  expect(document.body.textContent).not.toContain("secret detail");
  expect(screen.getByRole("link", { name: "Go to the dashboard" }).getAttribute("href")).toBe("/");
});
