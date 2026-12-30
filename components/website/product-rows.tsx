import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { CmsImage } from "@/components/shared/cms-image";
import { RichText } from "@/components/shared/rich-text";
import type { Product } from "@/lib/content/types";
import { Reveal } from "./motion";

/** The Products page: every product with its full text, photos on alternating sides. */
export function ProductRows({ products }: { products: Product[] }) {
  return (
    <ul className="wrap space-y-14 py-12 lg:space-y-20 lg:py-16">
      {products.map((p, i) => (
        <Reveal as="li" key={p.id} className="grid items-center gap-7 lg:grid-cols-2 lg:gap-16">
          <div className={`relative aspect-[4/3] overflow-hidden rounded-xl bg-sand ${i % 2 ? "lg:order-2" : ""}`}>
            <CmsImage media={p.mainImage?.mobile ?? p.mainImage} sizes="(min-width: 1024px) 50vw, 100vw" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-[0.16em] text-gold-deep uppercase">{p.name}</p>
            <h2 className="serif mt-2.5 text-[clamp(26px,2.9vw,38px)] leading-[1.12]">{p.headline || p.shortDescription || p.name}</h2>
            <RichText html={p.description} className="mt-4 text-[17px] leading-relaxed" />
            {p.features.length > 0 && (
              <>
                <h3 className="mt-6 text-sm font-semibold tracking-[0.12em]">WHY BUSINESSES CHOOSE THEM</h3>
                <ul className="mt-3.5 space-y-2">
                  {p.features.map((f) => <li key={f} className="flex gap-3"><Check aria-hidden className="mt-0.5 size-5 shrink-0 text-gold-deep" />{f}</li>)}
                </ul>
              </>
            )}
            <Link href={`/products/${p.slug}`} className="btn btn-gold btn-md mt-7">{p.ctaLabel || `Explore ${p.name}`} <ArrowRight aria-hidden /></Link>
          </div>
        </Reveal>
      ))}
    </ul>
  );
}
