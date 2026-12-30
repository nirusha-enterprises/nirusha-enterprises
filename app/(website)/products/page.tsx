import type { Metadata } from "next";
import { heroProps, PageHero } from "@/components/website/page-hero";
import { PageCta } from "@/components/website/page-cta";
import { ProductRows } from "@/components/website/product-rows";
import { PromotionsSection } from "@/components/website/sections";
import { getPageWithBanner } from "@/lib/content/page-data";
import { getPageBanners, getProducts } from "@/lib/content/public";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { page } = await getPageWithBanner("products");
  return pageMetadata("products", { title: page?.title ?? "Products", description: page?.intro });
}

export default async function ProductsPage() {
  const [{ page, banner }, products, promos] = await Promise.all([getPageWithBanner("products"), getProducts(), getPageBanners("products", "PROMOTIONAL")]);
  return (
    <>
      <PageHero {...heroProps(page, "Products", banner)} />
      <ProductRows products={products} />
      <PromotionsSection banners={promos} />
      <PageCta pageKey="products" />
    </>
  );
}
