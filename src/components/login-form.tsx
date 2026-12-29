"use client";

import { useLogin } from "@/hooks/use-session";
import { Button, cardClass, fieldClass } from "./ui";

export function LoginForm({ expired }: { expired: boolean }) {
  const login = useLogin();
  // Stay busy after success too, until the dashboard has opened.
  const busy = login.isPending || login.isSuccess;

  return (
    <form
      method="post"
      className={`${cardClass} w-full max-w-sm space-y-5 p-6`}
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        login.mutate({ email: String(form.get("email")), password: String(form.get("password")) });
      }}
    >
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">Sign in to service requests</h1>
        <p className="text-sm text-muted">The test accounts are in the project README.</p>
      </div>
      {expired && !login.error && <p role="status" className="text-sm">Your session ended. Sign in again to continue.</p>}
      <label className="block text-sm font-medium">
        Email
        <input name="email" type="email" autoComplete="username" required className={`${fieldClass} mt-1 w-full`} />
      </label>
      <label className="block text-sm font-medium">
        Password
        <input name="password" type="password" autoComplete="current-password" required className={`${fieldClass} mt-1 w-full`} />
      </label>
      {login.error && <p role="alert" className="text-sm text-danger">{login.error.message}</p>}
      <Button type="submit" variant="primary" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
    </form>
  );
}
