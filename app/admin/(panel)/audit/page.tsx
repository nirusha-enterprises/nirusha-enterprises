import type { Metadata } from "next";
import { Empty, PageHeader, Pager } from "@/components/admin/parts";
import { When } from "@/components/admin/ui";
import { auditLabel } from "@/lib/audit-labels";
import { requirePagePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Audit Log" };
const PER_PAGE = 50;

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requirePagePermission("audit.view");
  const page = Math.max(1, Math.trunc(Number((await searchParams).page)) || 1);
  const [rows, total] = await Promise.all([
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: PER_PAGE, skip: (page - 1) * PER_PAGE }),
    prisma.auditLog.count(),
  ]);
  return (
    <>
      <PageHeader title="Audit Log" description="Every sign-in, change, publish and export, newest first." />
      {rows.length ? (
        <ul className="a-card divide-y divide-[#eee6da]">
          {rows.map((a) => (
            <li key={a.id} className="flex flex-wrap justify-between gap-x-5 px-4 py-2.5">
              <span className="min-w-0 break-words"><span className="font-semibold">{a.userName || "Unknown"}</span> {auditLabel(a.action)} {a.target}{a.detail && <span className="text-muted"> ({a.detail})</span>}</span>
              <span className="text-[13px] text-muted"><When value={a.createdAt} /></span>
            </li>
          ))}
        </ul>
      ) : <Empty title="Nothing recorded yet" />}
      <Pager page={page} pages={Math.ceil(total / PER_PAGE)} href={(p) => `/admin/audit?page=${p}`} />
    </>
  );
}
