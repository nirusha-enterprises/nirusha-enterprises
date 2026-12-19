import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CollectionList, PublishPending } from "@/components/admin/collection-list";
import { PageHeader } from "@/components/admin/parts";
import { RecordForm } from "@/components/admin/record-form";
import { requirePagePermission } from "@/lib/auth/session";
import { formData, listRows } from "@/lib/content/admin-data";
import { getCollection } from "@/lib/content/collections";

type Props = { params: Promise<{ collection: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: getCollection((await params).collection)?.label };
}

const TABS = [{ key: "trust", label: "Trust Indicators" }, { key: "benefits", label: "Benefits" }];

export default async function CollectionPage({ params }: Props) {
  const c = getCollection((await params).collection);
  if (!c) notFound();
  const user = await requirePagePermission(c.permission);

  if (c.singleton) {
    const data = await formData(c, c.singleton, user);
    if (!data) notFound();
    return (
      <>
        <PageHeader title={c.label} description={c.description} />
        <RecordForm key={data.updatedAt} {...data} />
      </>
    );
  }

  const { rows, filters } = await listRows(c);
  const canPublish = user.permissions.includes("content.publish");
  return (
    <>
      <PageHeader title={TABS.some((t) => t.key === c.key) ? "Benefits & Trust Indicators" : c.label} description={c.description}>
        {canPublish && <PublishPending collection={c.key} count={rows.filter((r) => r.status === "changed").length} />}
        {!c.fixed && <Link className="a-btn primary" href={`/admin/${c.key}/new`}><Plus />Add {c.singular}</Link>}
      </PageHeader>
      {TABS.some((t) => t.key === c.key) && (
        <nav className="mb-4 flex gap-2" aria-label="Lists">
          {TABS.map((t) => <Link key={t.key} href={`/admin/${t.key}`} className={`a-btn small ${t.key === c.key ? "primary" : ""}`} aria-current={t.key === c.key ? "page" : undefined}>{t.label}</Link>)}
        </nav>
      )}
      <CollectionList collection={{ key: c.key, singular: c.singular, fixed: !!c.fixed, images: !!c.imageField, groupedOrder: c.key === "banners" || c.key === "navigation" }} rows={rows} filters={filters} canPublish={canPublish} />
    </>
  );
}
