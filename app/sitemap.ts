import type { MetadataRoute } from "next";
import { getCategories, getIndustries, getPages, getProducts, getSeo } from "@/lib/content/public";
import { absolute } from "@/lib/seo";

export const revalidate = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [pages, products, categories, industries] = await Promise.all([getPages(), getProducts(), getCategories(), getIndustries()]);
  const visible = await Promise.all(pages.map(async (p) => ((await getSeo(p.key))?.noIndex ? null : p)));
  return [
    ...visible.filter((p) => p !== null).map((p) => ({ url: absolute(p.key === "home" ? "/" : `/${p.key}`), lastModified: p.updatedAt })),
    ...products.filter((p) => !p.noIndex).map((p) => ({ url: absolute(`/products/${p.slug}`), lastModified: p.updatedAt })),
    ...categories.filter((c) => !c.noIndex && products.some((p) => p.categoryId === c.id)).map((c) => ({ url: absolute(`/products/category/${c.slug}`), lastModified: c.updatedAt })),
    ...industries.filter((x) => !x.noIndex && x.detailPage).map((x) => ({ url: absolute(`/industries/${x.slug}`), lastModified: x.updatedAt })),
  ];
}
