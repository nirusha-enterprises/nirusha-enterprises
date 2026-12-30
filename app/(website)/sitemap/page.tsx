import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/website/page-hero";
import { getIndustries, getPages, getPosts, getProducts } from "@/lib/content/public";
import { buildMetadata } from "@/lib/seo";

export const generateMetadata = (): Promise<Metadata> => buildMetadata({ title: "Sitemap", path: "/sitemap" });

export default async function SitemapPage() {
  const [pages, products, industries, posts] = await Promise.all([getPages(), getProducts(), getIndustries(), getPosts()]);
  const groups = [
    { title: "Pages", links: pages.map((p) => ({ label: p.title, href: p.key === "home" ? "/" : `/${p.key}` })) },
    { title: "Products", links: products.map((p) => ({ label: p.name, href: `/products/${p.slug}` })) },
    { title: "Industries", links: industries.filter((x) => x.detailPage).map((x) => ({ label: x.name, href: `/industries/${x.slug}` })) },
    { title: "Blogs", links: posts.map((p) => ({ label: p.title, href: `/blogs/${p.slug}` })) },
  ];
  return (
    <>
      <PageHero heading="Sitemap" />
      <div className="wrap grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        {groups.map((g) => (
          <section key={g.title}>
            <h2 className="serif text-2xl">{g.title}</h2>
            <ul className="mt-3 space-y-2">{g.links.map((l) => <li key={l.href}><Link href={l.href} className="hover:text-gold-deep hover:underline">{l.label}</Link></li>)}</ul>
          </section>
        ))}
      </div>
    </>
  );
}
