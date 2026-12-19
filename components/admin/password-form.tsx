"use client";

import { useActionState } from "react";
import { changeOwnPassword } from "@/app/admin/actions";

const FIELDS = [["current", "Current password", "current-password"], ["next", "New password", "new-password"], ["repeat", "Repeat new password", "new-password"]];

export function PasswordForm() {
  const [state, action, pending] = useActionState(changeOwnPassword, null);
  return (
    <form action={action} className="a-card max-w-md space-y-4 p-5">
      <h2>Change password</h2>
      {FIELDS.map(([name, label, auto]) => (
        <div key={name}><label className="a-label" htmlFor={name}>{label}</label><input id={name} name={name} type="password" autoComplete={auto} required className="a-input" /></div>
      ))}
      <p className="a-help">At least 12 characters.</p>
      {state?.message && <p role="alert" className={state.ok ? "font-medium text-[#265c2c]" : "a-error"}>{state.message}</p>}
      <button className="a-btn primary" disabled={pending}>{pending ? "Saving…" : "Change password"}</button>
    </form>
  );
}
