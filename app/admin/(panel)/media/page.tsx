import type { Metadata } from "next";
import { MediaLibrary } from "@/components/admin/media-library";
import { PageHeader } from "@/components/admin/parts";
import { requirePagePermission } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Media Library" };

export default async function MediaPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const user = await requirePagePermission("content.edit");
  const { id } = await searchParams;
  return (
    <>
      <PageHeader title="Media Library" description="Every image used on the website. Replacing a file updates it everywhere it appears." />
      <MediaLibrary canManage={user.permissions.includes("media.manage")} openId={typeof id === "string" ? id : null} />
    </>
  );
}
