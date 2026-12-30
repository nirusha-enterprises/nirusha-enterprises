import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { CmsImage } from "@/components/shared/cms-image";
import type { Product } from "@/lib/content/types";

export function ProductCard({ product, linkLabel, sizes }: { product: Product; linkLabel: string; sizes: string }) {
  const { mainImage } = product;
  const label = product.ctaLabel || linkLabel;
  return (
    <article className="card">
      <div className="pic">
        {mainImage?.mobile ? (
          <>
            <div className="contents max-lg:hidden"><CmsImage media={mainImage} sizes={sizes} alt="" /></div>
            <div className="contents lg:hidden"><CmsImage media={mainImage.mobile} sizes="(min-width: 768px) 33vw, 50vw" alt="" /></div>
          </>
        ) : (
          <CmsImage media={mainImage} sizes={sizes} alt="" />
        )}
      </div>
      <div className="body">
        <h3 className="serif">{product.name}</h3>
        {product.shortDescription && <p className="tag">{product.shortDescription}</p>}
        {product.summary && <p className="sum">{product.summary}</p>}
        <span className="arrow-link" aria-hidden>{label} <ArrowRight /></span>
      </div>
      <Link href={`/products/${product.slug}`} className="cover" aria-label={label.includes(product.name) ? label : `${label}: ${product.name}`} />
    </article>
  );
}
