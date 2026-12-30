import type { Metadata } from "next";
import { Reveal } from "@/components/website/motion";
import { PageCta } from "@/components/website/page-cta";
import { heroProps, PageHero } from "@/components/website/page-hero";
import { IndustryCard } from "@/components/website/sections";
import { getPageWithBanner } from "@/lib/content/page-data";
import { getIndustries } from "@/lib/content/public";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { page } = await getPageWithBanner("industries");
  return pageMetadata("industries", { title: page?.title ?? "Industries", description: page?.intro });
}

export default async function IndustriesPage() {
  const [{ page, banner }, industries] = await Promise.all([getPageWithBanner("industries"), getIndustries()]);
  return (
    <>
      <PageHero {...heroProps(page, "Industries", banner)} />
      <ul className="ind-page wrap grid gap-6 py-12 sm:grid-cols-2 lg:grid-cols-3 lg:py-16">
        {industries.map((x, i) => (
          <Reveal as="li" key={x.id} delay={(i % 3) * 0.07}>
            <IndustryCard industry={x} sizes="(min-width: 1024px) 33vw, 100vw" />
            {x.shortDescription && <p className="mt-3 text-muted">{x.shortDescription}</p>}
          </Reveal>
        ))}
      </ul>
      <PageCta pageKey="industries" />
    </>
  );
}
