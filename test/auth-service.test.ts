import { beforeEach, describe, expect, it } from "vitest";
import { credentialsFor, startServer } from "./helpers";

let server: Awaited<ReturnType<typeof startServer>>;
beforeEach(async () => { server = await startServer(); });

describe("sign-in", () => {
  it("gives the same error for an unknown email and a wrong password", async () => {
    const { auth } = server.container;
    const failure = (email: string) => auth.login({ email, password: "wrong" }).catch((e: Error) => [e.name, e.message]);
    expect(await failure("nobody@example.com")).toEqual(await failure(credentialsFor("admin").email));
  });

  it("blocks an account after 10 failed attempts, also when they arrive together, until the window ends", async () => {
    const { auth } = server.container;
    const { email, password } = credentialsFor("admin");
    await Promise.allSettled(Array.from({ length: 10 }, () => auth.login({ email, password: "wrong" })));
    await expect(auth.login({ email, password })).rejects.toMatchObject({ code: "too_many_attempts" });
    expect(server.events).toContain("login_blocked");
    server.clock.now += 15 * 60_000;
    await expect(auth.login({ email, password })).resolves.toBeTruthy();
  });
});

describe("sessions", () => {
  it("expire, and end at sign-out", async () => {
    const { auth } = server.container;
    const { token } = await auth.login(credentialsFor("viewer"));
    expect(auth.findSession(token)?.user.role).toBe("viewer");
    server.clock.now += 60_000;
    expect(auth.findSession(token)).toBeNull();

    const second = await auth.login(credentialsFor("viewer"));
    auth.logout(second.session);
    expect(auth.findSession(second.token)).toBeNull();
  });

  it("start new at every sign-in, and end the browser's previous one", async () => {
    const { auth } = server.container;
    const first = await auth.login(credentialsFor("admin"));
    const second = await auth.login(credentialsFor("admin"), first.token);
    expect(second.token).not.toBe(first.token);
    expect(auth.findSession(first.token)).toBeNull();
  });
});
