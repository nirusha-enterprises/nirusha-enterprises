import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TextPage } from "@/components/website/text-page";
import { getPageWithBanner } from "@/lib/content/page-data";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { page } = await getPageWithBanner("partner-with-us");
  return pageMetadata("partner-with-us", { title: page?.title ?? "Partner With Us", description: page?.intro, image: page?.image });
}

export default async function PartnerPage() {
  const { page, banner } = await getPageWithBanner("partner-with-us");
  return page ? <TextPage page={page} banner={banner} /> : notFound();
}
