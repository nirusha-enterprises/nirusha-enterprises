"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { deleteUser, saveUser } from "@/app/admin/actions";
import { Dialog, useAction, useUi, When } from "./ui";

type User = { id: string; name: string; email: string; active: boolean; roleId: string; roleName: string; lastLoginAt: string | null };
type Role = { id: string; name: string; description: string };

export function UserManager({ users, roles, currentId }: { users: User[]; roles: Role[]; currentId: string }) {
  const [editing, setEditing] = useState<User | "new" | null>(null);
  return (
    <>
      <ul className="a-card divide-y divide-[#eee6da]">
        {users.map((u) => (
          <li key={u.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
            <div className="min-w-0 flex-1 basis-48"><p className="truncate font-semibold">{u.name}{u.id === currentId && <span className="font-normal text-muted"> (you)</span>}</p><p className="truncate text-[13px] text-muted">{u.email}</p></div>
            <span className="a-badge">{u.roleName}</span>
            {!u.active && <span className="a-badge off">Deactivated</span>}
            <span className="text-[13px] text-muted">Last sign-in: <When value={u.lastLoginAt} empty="never" /></span>
            <button type="button" className="a-btn small" aria-label={`Edit ${u.name}`} onClick={() => setEditing(u)}>Edit</button>
          </li>
        ))}
      </ul>
      <button type="button" className="a-btn primary mt-4" onClick={() => setEditing("new")}><Plus />Add user</button>
      {editing && <UserDialog user={editing === "new" ? null : editing} roles={roles} isSelf={editing !== "new" && editing.id === currentId} onClose={() => setEditing(null)} />}
    </>
  );
}

function UserDialog({ user, roles, isSelf, onClose }: { user: User | null; roles: Role[]; isSelf: boolean; onClose: () => void }) {
  const { pending, run } = useAction();
  const { confirm } = useUi();
  const [form, setForm] = useState({ name: user?.name ?? "", email: user?.email ?? "", roleId: user?.roleId ?? roles.at(-1)!.id, active: user?.active ?? true, password: "" });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const remove = async () => {
    if (user && (await confirm({ title: "Delete this user?", body: `${user.name} can no longer sign in. Their past changes stay in the history.`, action: "Delete user", danger: true }))) run(() => deleteUser(user.id), { done: onClose });
  };
  return (
    <Dialog title={user ? `Edit ${user.name}` : "Add user"} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => saveUser(user?.id ?? null, form), { done: onClose }); }}>
        <div><label className="a-label" htmlFor="u-name">Name</label><input id="u-name" className="a-input" required maxLength={100} value={form.name} onChange={(e) => set({ name: e.target.value })} /></div>
        <div><label className="a-label" htmlFor="u-email">Email</label><input id="u-email" type="email" className="a-input" required maxLength={200} value={form.email} onChange={(e) => set({ email: e.target.value })} /></div>
        <div>
          <label className="a-label" htmlFor="u-role">Role</label>
          <select id="u-role" className="a-input" value={form.roleId} onChange={(e) => set({ roleId: e.target.value })}>{roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
          <p className="a-help">{roles.find((r) => r.id === form.roleId)?.description}</p>
        </div>
        <div>
          <label className="a-label" htmlFor="u-pass">{user ? "New password" : "Password"}</label>
          <input id="u-pass" type="password" autoComplete="new-password" className="a-input" required={!user} value={form.password} onChange={(e) => set({ password: e.target.value })} />
          <p className="a-help">At least 12 characters.{user && " Leave empty to keep the current one. Setting a new one signs the user out everywhere."}</p>
        </div>
        <label className="flex items-center gap-3 font-semibold"><input type="checkbox" role="switch" className="a-switch" checked={form.active} disabled={isSelf} onChange={(e) => set({ active: e.target.checked })} />Can sign in</label>
        <div className="flex justify-end gap-2 pt-2">
          {user && !isSelf && <button type="button" className="a-btn danger mr-auto" disabled={pending} onClick={remove}>Delete user</button>}
          <button type="button" className="a-btn" onClick={onClose}>Cancel</button>
          <button className="a-btn primary" disabled={pending}>{pending ? "Saving…" : "Save user"}</button>
        </div>
      </form>
    </Dialog>
  );
}
