import type { Metadata } from "next";
import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RichText } from "@/components/shared/rich-text";
import { Reveal } from "@/components/website/motion";
import { ProductCard } from "@/components/website/product-card";
import { ProductGallery } from "@/components/website/product-gallery";
import { getCategories, getProducts, getSite } from "@/lib/content/public";
import { buildMetadata, SITE_URL } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };
const find = async (slug: string) => (await getProducts()).find((p) => p.slug === slug) ?? notFound();

/** Empty on purpose: each page is rendered on its first visit and then cached until the next publish. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await find((await params).slug);
  return buildMetadata({
    title: p.seoTitle || p.name, description: p.seoDescription || p.shortDescription, path: `/products/${p.slug}`,
    image: p.ogImage ?? p.mainImage, canonical: p.canonicalUrl, noIndex: p.noIndex,
  });
}

export default async function ProductPage({ params }: Props) {
  const product = await find((await params).slug);
  const [products, categories, site] = await Promise.all([getProducts(), getCategories(), getSite()]);
  const category = categories.find((c) => c.id === product.categoryId);
  const images = product.images.length ? product.images : product.mainImage ? [product.mainImage] : [];
  const others = products.filter((p) => p.id !== product.id).slice(0, 4);
  const schema = {
    "@context": "https://schema.org", "@type": "Product", name: product.name, description: product.shortDescription || undefined,
    image: images.map((i) => SITE_URL + i.url), category: category?.name, url: `${SITE_URL}/products/${product.slug}`,
  };
  return (
    <>
      <div className="header-space" />
      <div className="wrap py-8 lg:py-12">
        <nav aria-label="Breadcrumb" className="mb-7 text-sm text-muted">
          <ol className="flex flex-wrap gap-2">
            <li><Link href="/products" className="hover:underline">Products</Link></li>
            {category && <li><span aria-hidden>/ </span><Link href={`/products/category/${category.slug}`} className="hover:underline">{category.name}</Link></li>}
            <li aria-current="page"><span aria-hidden>/ </span>{product.name}</li>
          </ol>
        </nav>
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <Reveal><ProductGallery images={images} name={product.name} /></Reveal>
          <Reveal delay={0.1}>
            <h1 className="serif text-[clamp(34px,4vw,52px)] leading-tight">{product.name}</h1>
            {(product.headline || product.shortDescription) && <p className="mt-2 text-xl text-gold-deep">{product.headline || product.shortDescription}</p>}
            <RichText html={product.description} className="mt-6 text-[17px] leading-relaxed" />
            {product.features.length > 0 && (
              <>
                <h2 className="mt-8 text-sm font-semibold tracking-[0.12em]">WHY BUSINESSES CHOOSE THEM</h2>
                <ul className="mt-4 space-y-2.5">
                  {product.features.map((f) => <li key={f} className="flex gap-3"><Check aria-hidden className="mt-0.5 size-5 shrink-0 text-gold-deep" />{f}</li>)}
                </ul>
              </>
            )}
            {product.specifications.length > 0 && (
              <div className="mt-8">
                <h2 className="serif text-2xl">Specifications</h2>
                <dl className="mt-3 divide-y divide-[var(--line)] border-y border-[var(--line)]">
                  {product.specifications.map((s) => (
                    <div key={s.label} className="grid grid-cols-[minmax(120px,38%)_1fr] gap-4 py-3"><dt className="text-muted">{s.label}</dt><dd>{s.value}</dd></div>
                  ))}
                </dl>
              </div>
            )}
            <Link href={`/get-a-quote?product=${product.slug}`} className="btn btn-gold btn-md mt-9">Request a Quote <ArrowRight aria-hidden /></Link>
          </Reveal>
        </div>
        {others.length > 0 && (
          <section className="mt-20">
            <h2 className="serif text-3xl">More products</h2>
            <ul className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
              {others.map((p) => <li key={p.id} className="tile"><ProductCard product={p} linkLabel={site?.viewDetailsLabel || "View Details"} sizes="(min-width: 1024px) 25vw, 50vw" /></li>)}
            </ul>
          </section>
        )}
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
    </>
  );
}
