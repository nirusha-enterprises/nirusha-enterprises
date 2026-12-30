import { Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Empty, PageHeader, Pager } from "@/components/admin/parts";
import { When } from "@/components/admin/ui";
import { requirePagePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { ENQUIRY_STATUSES, enquiryWhere } from "@/lib/enquiries";

export const metadata: Metadata = { title: "Contact Enquiries" };
const PER_PAGE = 25;

export default async function Enquiries({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requirePagePermission("enquiries.manage");
  const raw = await searchParams;
  const get = (k: string) => (typeof raw[k] === "string" ? raw[k] : "");
  const filter = { q: get("q"), status: get("status"), from: get("from"), to: get("to") };
  const page = Math.max(1, Math.trunc(Number(get("page"))) || 1);
  const where = enquiryWhere(filter);
  const [rows, total] = await Promise.all([
    prisma.contactEnquiry.findMany({ where, orderBy: { createdAt: "desc" }, take: PER_PAGE, skip: (page - 1) * PER_PAGE }),
    prisma.contactEnquiry.count({ where }),
  ]);
  const query = new URLSearchParams(Object.entries(filter).filter(([, v]) => v));
  const filtered = query.size > 0;

  return (
    <>
      <PageHeader title="Contact Enquiries" description="Messages sent through the contact and partner forms.">
        <a className="a-btn" href={`/api/admin/export?type=enquiries&${query}`}><Download />Export CSV{filtered && " (filtered)"}</a>
      </PageHeader>
      <form className="mb-4 flex flex-wrap items-end gap-2">
        <div className="min-w-48 flex-1"><label className="a-label" htmlFor="q">Search</label><input id="q" name="q" type="search" className="a-input" placeholder="Name, company, email, message…" defaultValue={filter.q} /></div>
        <div><label className="a-label" htmlFor="status">Status</label>
          <select id="status" name="status" className="a-input" defaultValue={filter.status}><option value="">Any</option>{ENQUIRY_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select>
        </div>
        <div><label className="a-label" htmlFor="from">From</label><input id="from" name="from" type="date" className="a-input" defaultValue={filter.from} /></div>
        <div><label className="a-label" htmlFor="to">To</label><input id="to" name="to" type="date" className="a-input" defaultValue={filter.to} /></div>
        <button className="a-btn primary !min-h-10">Filter</button>
        {filtered && <Link className="a-btn ghost !min-h-10" href="/admin/enquiries">Clear</Link>}
      </form>
      {rows.length ? (
        <ul className="a-card divide-y divide-[#eee6da]">
          {rows.map((e) => (
            <li key={e.id}>
              <Link href={`/admin/enquiries/${e.id}`} className="grid gap-x-5 gap-y-1 px-4 py-3 hover:bg-[#fbf8f2] sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto] sm:items-center">
                <span className="min-w-0"><span className="block truncate font-semibold">{e.name}</span><span className="block truncate text-[13px] text-muted">{e.company || e.email}</span></span>
                <span className="truncate text-muted">{(e.interest || e.productInterest) && <span className="text-charcoal">{[e.interest, e.productInterest].filter(Boolean).join(", ")}: </span>}{e.message}</span>
                <span className="flex items-center gap-3 sm:justify-end"><EnquiryBadge status={e.status} /><span className="text-[13px] text-muted"><When value={e.createdAt} /></span></span>
              </Link>
            </li>
          ))}
        </ul>
      ) : filtered ? <Empty title="No enquiries match these filters" /> : <Empty title="No enquiries yet">Messages appear here as soon as someone submits the form on the website.</Empty>}
      <Pager page={page} pages={Math.ceil(total / PER_PAGE)} href={(p) => `/admin/enquiries?${new URLSearchParams([...query, ["page", String(p)]])}`} />
    </>
  );
}

function EnquiryBadge({ status }: { status: string }) {
  const tone = { NEW: "changed", CONVERTED: "live", CONTACTED: "draft", IN_PROGRESS: "draft" }[status] ?? "";
  return <span className={`a-badge ${tone}`}>{ENQUIRY_STATUSES.find((s) => s.value === status)?.label}</span>;
}
