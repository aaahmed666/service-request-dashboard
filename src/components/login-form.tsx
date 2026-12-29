"use client";

import { useLogin } from "@/hooks/use-session";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { TextField } from "./ui/field";
import { Hint, Notice } from "./ui/text";

export function LoginForm({ expired }: { expired: boolean }) {
  const login = useLogin();
  // Stay busy after success too, until the dashboard has opened.
  const busy = login.isPending || login.isSuccess;

  return (
    <Card
      as="form"
      method="post"
      className="space-y-5 p-6 shadow-lg shadow-ink/5"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        login.mutate({ email: String(form.get("email")), password: String(form.get("password")) });
      }}
    >
      {expired && !login.error && <Notice>Your session ended. Sign in again to continue.</Notice>}
      <TextField label="Email" name="email" type="email" autoComplete="username" spellCheck={false} required />
      <TextField label="Password" name="password" type="password" autoComplete="current-password" required />
      {login.error && <Notice tone="error">{login.error.message}</Notice>}
      <Button type="submit" variant="primary" wide disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
      <Hint className="text-center">The test accounts are in the project README.</Hint>
    </Card>
  );
}
