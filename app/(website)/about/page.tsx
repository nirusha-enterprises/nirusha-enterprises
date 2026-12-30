import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { CmsImage } from "@/components/shared/cms-image";
import { Icon } from "@/components/shared/icon";
import { RichText } from "@/components/shared/rich-text";
import { SmartLink } from "@/components/shared/smart-link";
import { Reveal } from "@/components/website/motion";
import { heroProps, PageHero } from "@/components/website/page-hero";
import { SubpageCards } from "@/components/website/subpage-cards";
import { getPageWithBanner } from "@/lib/content/page-data";
import { getBenefits } from "@/lib/content/public";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { page } = await getPageWithBanner("about");
  return pageMetadata("about", { title: page?.title ?? "About", description: page?.intro, image: page?.image });
}

export default async function AboutPage() {
  const [{ page, banner }, benefits] = await Promise.all([getPageWithBanner("about"), getBenefits()]);
  return (
    <>
      <PageHero {...heroProps(page, "About", banner)} />
      <div className={`wrap grid gap-10 py-14 lg:gap-14 lg:py-20 ${page?.image ? "lg:grid-cols-[1fr_1.45fr]" : ""}`}>
        {page?.image && (
          <Reveal className="relative min-h-[280px] overflow-hidden rounded-xl"><CmsImage media={page.image} sizes="(min-width: 1024px) 40vw, 100vw" /></Reveal>
        )}
        <div className="space-y-8">
          <RichText html={page?.body ?? ""} className="text-[17px] leading-relaxed" />
          <SubpageCards parent="about" />
          {page?.ctaLabel && page.ctaUrl && <SmartLink href={page.ctaUrl} className="btn btn-gold btn-md">{page.ctaLabel} <ArrowRight aria-hidden /></SmartLink>}
        </div>
      </div>
      {benefits.length > 0 && (
        <section id="benefits" aria-label="What we stand for" className="scroll-mt-24 bg-cream py-14">
          <ul className="wrap grid gap-x-6 gap-y-10 text-center sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map((b, i) => (
              <Reveal as="li" key={b.id} delay={i * 0.08}>
                <Icon name={b.icon} gold className="mx-auto size-12" />
                <h2 className="serif mt-3 text-lg leading-snug font-medium">{b.label}</h2>
                {b.description && <p className="mt-1.5 text-muted">{b.description}</p>}
              </Reveal>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
