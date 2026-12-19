import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/website/page-hero";
import { ProductListing } from "@/components/website/product-listing";
import { getCategories } from "@/lib/content/public";
import { buildMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };
const find = async (slug: string) => (await getCategories()).find((c) => c.slug === slug) ?? notFound();

/** Empty on purpose: each page is rendered on its first visit and then cached until the next publish. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await find((await params).slug);
  return buildMetadata({
    title: c.seoTitle || c.name, description: c.seoDescription || c.description, path: `/products/category/${c.slug}`,
    image: c.ogImage ?? c.image, canonical: c.canonicalUrl, noIndex: c.noIndex,
  });
}

export default async function CategoryPage({ params }: Props) {
  const c = await find((await params).slug);
  return (
    <>
      <PageHero heading={c.name} intro={c.description} image={c.image} crumbs={[{ label: "Products", href: "/products" }, { label: c.name }]} />
      <ProductListing active={`/products/category/${c.slug}`} filter={(p) => p.categoryId === c.id} />
    </>
  );
}
