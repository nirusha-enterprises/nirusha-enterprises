import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/parts";
import { UserManager } from "@/components/admin/users";
import { requirePagePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { PERMISSIONS, type Permission } from "@/lib/permissions";

export const metadata: Metadata = { title: "Admin Users" };

export default async function Users() {
  const user = await requirePagePermission("users.manage");
  const [users, roles] = await Promise.all([
    prisma.adminUser.findMany({ orderBy: { createdAt: "asc" }, select: { id: true, name: true, email: true, active: true, lastLoginAt: true, roleId: true, role: { select: { name: true } } } }),
    prisma.role.findMany(),
  ]);
  const order = ["owner", "publisher", "editor", "sales"];
  roles.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  return (
    <>
      <PageHeader title="Admin Users" description="Who can sign in here, and what each person may do. Permissions are checked on the server for every action." />
      <UserManager
        currentId={user.id}
        users={users.map((u) => ({ id: u.id, name: u.name, email: u.email, active: u.active, roleId: u.roleId, roleName: u.role.name, lastLoginAt: u.lastLoginAt?.toISOString() ?? null }))}
        roles={roles.map((r) => ({ id: r.id, name: r.name, description: r.description }))}
      />
      <h2 className="mt-8 mb-3">What each role may do</h2>
      <div className="a-card overflow-x-auto">
        <table className="w-full min-w-[560px] text-left">
          <thead><tr className="border-b border-[#e6ddd0]"><th className="px-4 py-2.5 font-semibold">Permission</th>{roles.map((r) => <th key={r.id} className="px-4 py-2.5 font-semibold">{r.name}</th>)}</tr></thead>
          <tbody className="divide-y divide-[#eee6da]">
            {(Object.keys(PERMISSIONS) as Permission[]).map((p) => (
              <tr key={p}><td className="px-4 py-2">{PERMISSIONS[p]}</td>{roles.map((r) => <td key={r.id} className="px-4 py-2">{r.permissions.includes(p) ? "Yes" : <span className="text-muted">No</span>}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
