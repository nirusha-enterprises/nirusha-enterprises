import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/admin/parts";
import { RecordForm } from "@/components/admin/record-form";
import { requirePagePermission } from "@/lib/auth/session";
import { formData } from "@/lib/content/admin-data";
import { getCollection } from "@/lib/content/collections";

type Props = { params: Promise<{ collection: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = getCollection((await params).collection);
  return { title: c && `Edit ${c.singular}` };
}

export default async function RecordPage({ params }: Props) {
  const { collection, id } = await params;
  const c = getCollection(collection);
  if (!c) notFound();
  const user = await requirePagePermission(c.permission);
  if (c.singleton) redirect(`/admin/${c.key}`);
  const isNew = id === "new";
  if (isNew && c.fixed) notFound();
  const data = await formData(c, isNew ? null : id, user);
  if (!data) notFound();
  return (
    <>
      <Link href={`/admin/${c.key}`} className="mb-3 inline-flex items-center gap-1.5 text-muted hover:text-charcoal"><ArrowLeft size={15} />{c.label}</Link>
      <PageHeader title={isNew ? `New ${c.singular}` : String(data.initial[c.titleField] || `Edit ${c.singular}`)} />
      <RecordForm key={data.updatedAt ?? "new"} {...data} />
    </>
  );
}
