import type { Metadata } from "next";
import { heroProps, PageHero } from "@/components/website/page-hero";
import { ProductListing } from "@/components/website/product-listing";
import { getPageWithBanner } from "@/lib/content/page-data";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { page } = await getPageWithBanner("products");
  return pageMetadata("products", { title: page?.title ?? "Products", description: page?.intro });
}

export default async function ProductsPage() {
  const { page, banner } = await getPageWithBanner("products");
  return (
    <>
      <PageHero {...heroProps(page, "Products", banner)} />
      <ProductListing active="/products" />
    </>
  );
}
