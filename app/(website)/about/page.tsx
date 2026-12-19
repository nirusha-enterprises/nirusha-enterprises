import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { CmsImage } from "@/components/shared/cms-image";
import { Icon } from "@/components/shared/icon";
import { RichText } from "@/components/shared/rich-text";
import { SmartLink } from "@/components/shared/smart-link";
import { Reveal } from "@/components/website/motion";
import { heroProps, PageHero } from "@/components/website/page-hero";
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
      <div className="wrap grid items-start gap-10 py-14 lg:grid-cols-2 lg:gap-16 lg:py-20">
        <Reveal>
          <RichText html={page?.body ?? ""} className="text-[17px] leading-relaxed" />
          {page?.ctaLabel && page.ctaUrl && <SmartLink href={page.ctaUrl} className="btn btn-gold btn-md mt-8">{page.ctaLabel} <ArrowRight aria-hidden /></SmartLink>}
        </Reveal>
        {page?.image && (
          <Reveal delay={0.1} className="relative aspect-[4/3] overflow-hidden rounded-xl"><CmsImage media={page.image} sizes="(min-width: 1024px) 50vw, 100vw" /></Reveal>
        )}
      </div>
      {benefits.length > 0 && (
        <section id="benefits" aria-label="What we stand for" className="scroll-mt-24 bg-cream py-14">
          <ul className="wrap grid gap-x-6 gap-y-10 text-center sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map((b, i) => (
              <Reveal as="li" key={b.id} delay={i * 0.08}>
                <Icon name={b.icon} gold className="mx-auto size-12" />
                <h2 className="serif mt-3 text-xl font-medium">{b.label}</h2>
                {b.description && <p className="mt-1.5 text-muted">{b.description}</p>}
              </Reveal>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
