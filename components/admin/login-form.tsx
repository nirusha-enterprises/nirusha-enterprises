"use client";

import { useActionState } from "react";
import { login } from "@/app/admin/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, {});
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="a-label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required className="a-input" />
      </div>
      <div>
        <label className="a-label" htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="a-input" />
      </div>
      {state.error && <p role="alert" className="a-error">{state.error}</p>}
      <button className="a-btn primary w-full" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      <p className="a-help">Forgot your password? An owner can set a new one under Admin Users.</p>
    </form>
  );
}
