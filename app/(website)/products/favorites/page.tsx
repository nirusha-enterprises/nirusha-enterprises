import type { Metadata } from "next";
import { PageHero } from "@/components/website/page-hero";
import { ProductListing } from "@/components/website/product-listing";
import { buildMetadata } from "@/lib/seo";

export const generateMetadata = (): Promise<Metadata> => buildMetadata({ title: "Customer favorites", path: "/products/favorites" });

export default function FavoritesPage() {
  return (
    <>
      <PageHero heading="Customer favorites" crumbs={[{ label: "Products", href: "/products" }, { label: "Customer favorites" }]} />
      <ProductListing active="/products/favorites" filter={(p) => p.featured} />
    </>
  );
}
