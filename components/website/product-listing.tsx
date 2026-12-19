import Link from "next/link";
import { getCategories, getProducts, getSite } from "@/lib/content/public";
import type { Product } from "@/lib/content/types";
import { Reveal } from "./motion";
import { ProductCard } from "./product-card";

export async function ProductListing({ active, filter }: { active: string; filter?: (p: Product) => boolean }) {
  const [products, categories, site] = await Promise.all([getProducts(), getCategories(), getSite()]);
  const items = filter ? products.filter(filter) : products;
  const used = categories.filter((c) => products.some((p) => p.categoryId === c.id));
  const tabs = [
    { label: "All products", href: "/products" },
    ...(products.some((p) => p.featured) ? [{ label: "Customer favorites", href: "/products/favorites" }] : []),
    ...used.map((c) => ({ label: c.name, href: `/products/category/${c.slug}` })),
  ];
  return (
    <div className="wrap py-12 lg:py-16">
      <nav aria-label="Product categories" className="mb-9 flex flex-wrap gap-2.5">
        {tabs.map((t) => (
          <Link key={t.href} href={t.href} scroll={false} aria-current={t.href === active ? "page" : undefined}
            className="rounded-full border border-[#cdbb9f] px-4.5 py-2 text-[15px] transition-colors hover:bg-sand aria-[current=page]:border-charcoal aria-[current=page]:bg-charcoal aria-[current=page]:text-white">
            {t.label}
          </Link>
        ))}
      </nav>
      {items.length ? (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p, i) => (
            <Reveal as="li" key={p.id} delay={(i % 3) * 0.07} className="tile">
              <ProductCard product={p} linkLabel={site?.viewDetailsLabel || "View Details"} sizes="(min-width: 1024px) 33vw, 50vw" />
            </Reveal>
          ))}
        </ul>
      ) : (
        <p className="py-10 text-lg text-muted">There are no products here at the moment. <Link href="/contact" className="text-gold-deep underline">Contact us</Link> and we will help you find what you need.</p>
      )}
    </div>
  );
}
