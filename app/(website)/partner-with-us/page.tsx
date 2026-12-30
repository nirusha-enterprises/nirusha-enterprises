import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { RichText } from "@/components/shared/rich-text";
import { SmartLink } from "@/components/shared/smart-link";
import { heroProps, PageHero } from "@/components/website/page-hero";
import { SubpageCards } from "@/components/website/subpage-cards";
import { getPageWithBanner } from "@/lib/content/page-data";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { page } = await getPageWithBanner("partner-with-us");
  return pageMetadata("partner-with-us", { title: page?.title ?? "Partner With Us", description: page?.intro, image: page?.image });
}

export default async function PartnerPage() {
  const { page, banner } = await getPageWithBanner("partner-with-us");
  if (!page) notFound();
  return (
    <>
      <PageHero {...heroProps(page, page.title, banner)} />
      <div className="wrap space-y-9 py-12 lg:py-16">
        <RichText html={page.body} className="max-w-[72ch] text-[17px] leading-relaxed" />
        <SubpageCards parent="partner-with-us" />
        {page.ctaLabel && page.ctaUrl && <SmartLink href={page.ctaUrl} className="btn btn-gold btn-md">{page.ctaLabel} <ArrowRight aria-hidden /></SmartLink>}
      </div>
    </>
  );
}
