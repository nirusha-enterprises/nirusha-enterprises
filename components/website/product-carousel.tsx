"use client";

import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Product } from "@/lib/content/types";
import { ProductCard } from "./product-card";

/** One card at a time on phones (swipe, arrows or dots); a five-card row on desktop that scrolls when there are more. */
export function ProductCarousel({ products, linkLabel }: { products: Product[]; linkLabel: string }) {
  const track = useRef<HTMLUListElement>(null);
  const router = useRouter();
  const [active, setActive] = useState(0);
  const [edges, setEdges] = useState({ start: true, end: false, scrollable: true });

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const middle = el.scrollLeft + el.clientWidth / 2;
    const cards = [...el.children] as HTMLElement[];
    const distance = cards.map((c) => Math.abs(c.offsetLeft + c.offsetWidth / 2 - middle));
    setActive(distance.indexOf(Math.min(...distance)));
    const max = el.scrollWidth - el.clientWidth;
    setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft >= max - 4, scrollable: max > 8 });
  }, []);

  useEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    if (track.current) observer.observe(track.current);
    return () => observer.disconnect();
  }, [measure]);

  const goTo = (i: number) => {
    const el = track.current;
    const card = el?.children[i] as HTMLElement | undefined;
    if (el && card) el.scrollTo({ left: card.offsetLeft + card.offsetWidth / 2 - el.clientWidth / 2, behavior: "smooth" });
  };
  const desktop = () => window.innerWidth >= 1024;
  const step = (direction: 1 | -1) => {
    if (desktop()) {
      // With five or fewer products there is nothing to scroll to, so the arrow opens the full range instead.
      if (direction === 1 && (!edges.scrollable || edges.end)) return router.push("/products");
      return track.current?.scrollBy({ left: direction * track.current.clientWidth * 0.8, behavior: "smooth" });
    }
    goTo((active + direction + products.length) % products.length);
  };

  return (
    <div className="carousel" role="group" aria-roledescription="carousel" aria-label="Products">
      <ul ref={track} className={`track ${products.length < 5 ? "few" : ""}`} onScroll={measure}>
        {products.map((p) => (
          <li key={p.id}><ProductCard product={p} linkLabel={linkLabel} sizes="(min-width: 1024px) 20vw, 50vw" /></li>
        ))}
      </ul>
      <button type="button" className={`round-btn side-arrow prev ${edges.start ? "" : "can"}`} aria-label="Previous product" onClick={() => step(-1)}>
        <ChevronLeft aria-hidden />
      </button>
      <button type="button" className={`round-btn side-arrow next ${edges.scrollable && !edges.end ? "can" : ""}`} aria-label={edges.scrollable && !edges.end ? "Next product" : "All products"} onClick={() => step(1)}>
        <ChevronRight aria-hidden className="lg:hidden" />
        <ArrowRight aria-hidden className="max-lg:hidden" />
      </button>
      <div className="dots">
        {products.map((p, i) => (
          <button key={p.id} type="button" className="dot" aria-label={`Show ${p.name}`} aria-current={i === active} onClick={() => goTo(i)} />
        ))}
      </div>
    </div>
  );
}
