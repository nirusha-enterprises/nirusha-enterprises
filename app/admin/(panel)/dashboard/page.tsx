import { Prisma } from "@prisma/client";
import type { Metadata } from "next";
import Link from "next/link";
import { PublishEverything } from "@/components/admin/publish-everything";
import { PageHeader } from "@/components/admin/parts";
import { When } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth/session";
import { pendingByCollection } from "@/lib/content/mutations";
import { prisma } from "@/lib/db";
import { ENQUIRY_STATUSES } from "@/lib/enquiries";
import { auditLabel } from "@/lib/audit-labels";

export const metadata: Metadata = { title: "Dashboard" };

/** Facts only the business can supply. Nothing here is invented on the website; the spot stays empty until filled in. */
async function missingInput() {
  const [site, footer, policies, products, total, noAlt] = await Promise.all([
    prisma.siteSettings.findUnique({ where: { id: "site" } }),
    prisma.footerSettings.findUnique({ where: { id: "footer" } }),
    prisma.page.findMany({ where: { key: { in: ["shipping-info", "returns", "privacy-policy", "terms-of-use"] }, body: "" }, orderBy: { sortOrder: "asc" } }),
    prisma.product.count({ where: { archivedAt: null, specifications: { equals: [] } } }),
    prisma.product.count({ where: { archivedAt: null } }),
    prisma.mediaAsset.count({ where: { alt: "" } }),
  ]);
  const items: { text: string; href: string; permission: string }[] = [];
  const contact = [!site?.email && "email", !site?.phone && "phone", !site?.whatsapp && "WhatsApp", !site?.address && "address", !site?.businessHours && "business hours"].filter(Boolean);
  if (contact.length) items.push({ text: `Contact details missing: ${contact.join(", ")}`, href: "/admin/site", permission: "settings.manage" });
  const social = [!footer?.facebookUrl && "Facebook", !footer?.instagramUrl && "Instagram", !footer?.youtubeUrl && "YouTube", !footer?.linkedinUrl && "LinkedIn"].filter(Boolean);
  if (social.length) items.push({ text: `Social profiles without an address: ${social.join(", ")}`, href: "/admin/footer", permission: "content.edit" });
  for (const p of policies) items.push({ text: `${p.title}: the page has no text yet`, href: `/admin/pages/${p.id}`, permission: "content.edit" });
  if (products) items.push({ text: `${products} of ${total} products have no specifications`, href: "/admin/products", permission: "content.edit" });
  if (noAlt) items.push({ text: `${noAlt} images have no alt text (fine for pure decoration)`, href: "/admin/media", permission: "content.edit" });
  return items;
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireUser();
  const can = (p: string) => (user.permissions as string[]).includes(p);
  const [pending, missing, counts, enquiries, activity] = await Promise.all([
    can("content.edit") ? pendingByCollection() : [],
    can("content.edit") ? missingInput() : [],
    Promise.all([
      prisma.product.count({ where: { published: { not: Prisma.DbNull } } }),
      prisma.contactEnquiry.count({ where: { status: "NEW" } }),
      prisma.newsletterSubscriber.count({ where: { unsubscribedAt: null } }),
      prisma.mediaAsset.count(),
    ]),
    can("enquiries.manage") ? prisma.contactEnquiry.findMany({ orderBy: { createdAt: "desc" }, take: 5 }) : [],
    can("audit.view") ? prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 8 }) : [],
  ]);
  const visiblePending = pending.filter((p) => can(p.collection.permission));
  const live = visiblePending.reduce((n, p) => n + p.live, 0);
  const tiles = [
    { label: "Live products", value: counts[0], href: "/admin/products", show: can("content.edit") },
    { label: "New enquiries", value: counts[1], href: "/admin/enquiries?status=NEW", show: can("enquiries.manage") },
    { label: "Newsletter subscribers", value: counts[2], href: "/admin/newsletter", show: can("newsletter.manage") },
    { label: "Images", value: counts[3], href: "/admin/media", show: can("content.edit") },
  ].filter((t) => t.show);
  const todo = missing.filter((m) => can(m.permission));

  return (
    <>
      <PageHeader title={`Welcome, ${user.name}`} description="What is live, what is waiting, and what the website still needs from you." />
      {(await searchParams).denied && <p role="alert" className="mb-5 rounded-lg bg-[#f3e0dc] px-4 py-3 font-medium text-[#8b3024]">Your role does not give access to that page.</p>}
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="a-card px-5 py-4 hover:border-gold">
            <span className="text-muted">{t.label}</span>
            <span className="mt-0.5 block text-2xl font-semibold">{t.value}</span>
          </Link>
        ))}
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="space-y-5">
        {can("content.edit") && (
          <section className="a-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2>Waiting to be published</h2>
              {live > 0 && can("content.publish") && <PublishEverything count={live} />}
            </div>
            {visiblePending.length ? (
              <ul className="mt-3 divide-y divide-[#eee6da]">
                {visiblePending.map((p) => (
                  <li key={p.collection.key}>
                    <Link href={`/admin/${p.collection.key}`} className="flex justify-between gap-3 py-2 hover:underline">
                      <span className="font-medium">{p.collection.label}</span>
                      <span className="text-muted">{[p.live && `${p.live} changed`, p.drafts && `${p.drafts} new draft${p.drafts > 1 ? "s" : ""}`].filter(Boolean).join(", ")}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-2 text-muted">Everything is published. Visitors see the latest version.</p>}
          </section>
        )}
        {can("enquiries.manage") && (
          <section className="a-card p-5">
            <h2>Latest enquiries</h2>
            {enquiries.length ? (
              <ul className="mt-3 divide-y divide-[#eee6da]">
                {enquiries.map((e) => (
                  <li key={e.id}>
                    <Link href={`/admin/enquiries/${e.id}`} className="flex justify-between gap-3 py-2 hover:underline">
                      <span className="min-w-0 truncate"><span className="font-medium">{e.name}</span>{e.company && `, ${e.company}`}</span>
                      <span className="text-right text-muted">{ENQUIRY_STATUSES.find((s) => s.value === e.status)?.label} · <When value={e.createdAt} /></span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-2 text-muted">No enquiries yet. They appear here as soon as someone uses the form.</p>}
          </section>
        )}
        </div>
        <div className="space-y-5">
        {todo.length > 0 && (
          <section className="a-card p-5">
            <h2>Needs your input</h2>
            <ul className="mt-3 divide-y divide-[#eee6da]">
              {todo.map((m) => <li key={m.text}><Link href={m.href} className="block py-2 hover:underline">{m.text}</Link></li>)}
            </ul>
          </section>
        )}
        {can("audit.view") && (
          <section className="a-card p-5">
            <div className="flex justify-between"><h2>Recent activity</h2><Link href="/admin/audit" className="text-muted underline">Full log</Link></div>
            <ul className="mt-3 divide-y divide-[#eee6da]">
              {activity.map((a) => (
                <li key={a.id} className="flex justify-between gap-3 py-2">
                  <span className="min-w-0"><span className="font-medium">{a.userName || "Unknown"}</span> {auditLabel(a.action)}{a.target && <span className="text-muted"> {a.target}</span>}</span>
                  <span className="shrink-0 text-muted"><When value={a.createdAt} /></span>
                </li>
              ))}
            </ul>
          </section>
        )}
        </div>
      </div>
    </>
  );
}
