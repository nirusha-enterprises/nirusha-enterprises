import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EnquiryNoteForm, EnquiryStatusSelect } from "@/components/admin/enquiry";
import { PageHeader } from "@/components/admin/parts";
import { When } from "@/components/admin/ui";
import { requirePagePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Enquiry" };

export default async function EnquiryPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePagePermission("enquiries.manage");
  const e = await prisma.contactEnquiry.findUnique({
    where: { id: (await params).id },
    include: { notes: { orderBy: { createdAt: "desc" }, include: { author: { select: { name: true } } } } },
  });
  if (!e) notFound();
  const details: [string, React.ReactNode][] = [
    ["Company", e.company],
    ["Email", <a key="e" className="underline" href={`mailto:${e.email}`}>{e.email}</a>],
    ["Phone", e.phone && <a key="p" className="underline" href={`tel:${e.phone.replace(/[^+\d]/g, "")}`}>{e.phone}</a>],
    ["City", e.city],
    ["Interested in", e.interest],
    ["Product", e.productInterest],
    // Asked for by the earlier version of the form
    ...(e.quantity ? [["Quantity", e.quantity] as [string, React.ReactNode]] : []),
    ["Received", <When key="w" value={e.createdAt} />],
  ];
  return (
    <>
      <Link href="/admin/enquiries" className="mb-3 inline-flex items-center gap-1.5 text-muted hover:text-charcoal"><ArrowLeft size={15} />Contact Enquiries</Link>
      <PageHeader title={e.name}><EnquiryStatusSelect id={e.id} status={e.status} /></PageHeader>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="a-card p-5">
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {details.map(([k, v]) => <div key={k}><dt className="text-[13px] text-muted">{k}</dt><dd className="font-medium break-words">{v || "—"}</dd></div>)}
          </dl>
          <h2 className="mt-6 border-t border-[#eee6da] pt-5">Message</h2>
          <p className="mt-2 break-words whitespace-pre-wrap">{e.message}</p>
        </section>
        <section className="a-card p-5">
          <h2>Internal notes</h2>
          <EnquiryNoteForm id={e.id} />
          <ul className="mt-4 space-y-4">
            {e.notes.map((n) => (
              <li key={n.id} className="border-t border-[#eee6da] pt-3"><p className="break-words whitespace-pre-wrap">{n.body}</p><p className="a-help">{n.author?.name ?? "Former user"}, <When value={n.createdAt} /></p></li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
