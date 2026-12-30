import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { notFound } from "next/navigation";
import { RichText } from "@/components/shared/rich-text";
import { SmartLink } from "@/components/shared/smart-link";
import { PageHero } from "@/components/website/page-hero";
import { ProductCard } from "@/components/website/product-card";
import { getIndustries, getProducts, getSite } from "@/lib/content/public";
import { buildMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };
const find = async (slug: string) => (await getIndustries()).find((x) => x.slug === slug && x.detailPage) ?? notFound();

/** Empty on purpose: each page is rendered on its first visit and then cached until the next publish. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const x = await find((await params).slug);
  return buildMetadata({
    title: x.seoTitle || x.name, description: x.seoDescription || x.shortDescription, path: `/industries/${x.slug}`,
    image: x.ogImage ?? x.image, canonical: x.canonicalUrl, noIndex: x.noIndex,
  });
}

export default async function IndustryPage({ params }: Props) {
  const x = await find((await params).slug);
  const [products, site] = await Promise.all([getProducts(), getSite()]);
  return (
    <>
      <PageHero eyebrow={x.headline ? x.name : undefined} heading={x.headline || x.name} intro={x.headline ? undefined : x.shortDescription} image={x.image} crumbs={[{ label: "Industries", href: "/industries" }, { label: x.name }]} />
      <div className="wrap py-12 lg:py-16">
        <RichText html={x.description} className="max-w-[70ch] text-[17px] leading-relaxed" />
        <SmartLink href={x.ctaUrl || "/get-a-quote"} className="btn btn-gold btn-md mt-7">{x.ctaLabel || "Request a Quote"} <ArrowRight aria-hidden /></SmartLink>
        {products.length > 0 && (
          <section className="mt-16">
            <h2 className="serif text-3xl">Our range</h2>
            <ul className={`mt-6 grid grid-cols-2 gap-4 lg:gap-5 ${products.length === 5 ? "lg:grid-cols-5" : "lg:grid-cols-4"}`}>
              {products.slice(0, 8).map((p) => <li key={p.id} className="tile"><ProductCard product={p} linkLabel={site?.viewDetailsLabel || "View Details"} sizes="(min-width: 1024px) 25vw, 50vw" /></li>)}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
