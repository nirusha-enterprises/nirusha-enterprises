import { Download } from "lucide-react";
import type { Metadata } from "next";
import { Empty, PageHeader, Pager } from "@/components/admin/parts";
import { When } from "@/components/admin/ui";
import { requirePagePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Newsletter Subscribers" };
const PER_PAGE = 50;

export default async function Newsletter({ searchParams }: { searchParams: Promise<{ q?: string | string[]; page?: string }> }) {
  await requirePagePermission("newsletter.manage");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const page = Math.max(1, Math.trunc(Number(params.page)) || 1);
  const where = q ? { email: { contains: q, mode: "insensitive" as const } } : {};
  const [rows, total] = await Promise.all([
    prisma.newsletterSubscriber.findMany({ where, orderBy: { createdAt: "desc" }, take: PER_PAGE, skip: (page - 1) * PER_PAGE }),
    prisma.newsletterSubscriber.count({ where }),
  ]);
  return (
    <>
      <PageHeader title="Newsletter Subscribers" description="Addresses collected in the website footer, with the consent given. No email service is connected, so this website does not send newsletters itself: export the list to the service you use.">
        <a className="a-btn" href={`/api/admin/export?type=newsletter${q ? `&q=${encodeURIComponent(q)}` : ""}`}><Download />Export CSV</a>
      </PageHeader>
      <form className="mb-4 flex gap-2">
        <input name="q" type="search" aria-label="Search by email" placeholder="Search by email" className="a-input max-w-sm" defaultValue={q} />
        <button className="a-btn primary !min-h-10">Search</button>
      </form>
      {rows.length ? (
        <ul className="a-card divide-y divide-[#eee6da]">
          {rows.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1 px-4 py-3">
              <span className="min-w-0"><span className="block font-semibold break-all">{s.email}</span><span className="block text-[13px] text-muted">Consent <When value={s.consentAt} />{s.consentText && `: “${s.consentText}”`}</span></span>
              <span className="flex items-center gap-2">{s.unsubscribedAt ? <span className="a-badge">Unsubscribed <When value={s.unsubscribedAt} /></span> : <span className="a-badge live">Subscribed</span>}</span>
            </li>
          ))}
        </ul>
      ) : <Empty title={q ? "No subscribers match this search" : "No subscribers yet"} />}
      <Pager page={page} pages={Math.ceil(total / PER_PAGE)} href={(p) => `/admin/newsletter?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`} />
    </>
  );
}
