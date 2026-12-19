import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { CmsImage } from "@/components/shared/cms-image";
import { RichText } from "@/components/shared/rich-text";
import { SmartLink } from "@/components/shared/smart-link";
import type { Banner, Page } from "@/lib/content/types";
import { heroProps, PageHero } from "./page-hero";

/** Layout for pages that are mostly text: shipping, returns, legal pages and any page added in the CMS. */
export function TextPage({ page, banner }: { page: Page; banner?: Banner }) {
  return (
    <>
      <PageHero {...heroProps(page, page.title, banner)} />
      <div className="wrap py-12 lg:py-16">
        {page.image && <div className="relative mb-10 aspect-[21/9] overflow-hidden rounded-xl"><CmsImage media={page.image} sizes="(min-width: 1240px) 1140px, 100vw" /></div>}
        {page.body ? (
          <RichText html={page.body} className="max-w-[72ch] text-[17px] leading-relaxed" />
        ) : (
          <p className="max-w-[60ch] text-lg text-muted">
            Details for this page are being prepared. Please <Link href="/contact" className="text-gold-deep underline underline-offset-4">contact us</Link> and we will answer your question directly.
          </p>
        )}
        {page.ctaLabel && page.ctaUrl && <SmartLink href={page.ctaUrl} className="btn btn-gold btn-md mt-9">{page.ctaLabel} <ArrowRight aria-hidden /></SmartLink>}
      </div>
    </>
  );
}
