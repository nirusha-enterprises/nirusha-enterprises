"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/**
 * A row that scrolls sideways with round arrow buttons (desktop). When everything already fits,
 * the next arrow opens `moreHref` instead, so it is never a dead button.
 */
export function Scroller({ label, listClassName, moreHref, children }: { label: string; listClassName: string; moreHref?: string; children: ReactNode }) {
  const list = useRef<HTMLUListElement>(null);
  const router = useRouter();
  const [edges, setEdges] = useState({ start: true, end: true });

  const measure = useCallback(() => {
    const el = list.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft >= max - 4 });
  }, []);

  useEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    if (list.current) observer.observe(list.current);
    return () => observer.disconnect();
  }, [measure]);

  const step = (direction: 1 | -1) => {
    const el = list.current;
    if (!el) return;
    if (direction === 1 && edges.end && moreHref) return router.push(moreHref);
    el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <div className="scroller" role="group" aria-label={label}>
      <button type="button" className="round-btn scroll-btn prev" aria-label="Scroll back" disabled={edges.start} onClick={() => step(-1)}>
        <ArrowLeft aria-hidden />
      </button>
      <ul ref={list} className={listClassName} onScroll={measure}>{children}</ul>
      <button
        type="button"
        className="round-btn scroll-btn next"
        aria-label={edges.end && moreHref ? "See all" : "Scroll on"}
        disabled={edges.end && !moreHref}
        onClick={() => step(1)}
      >
        <ArrowRight aria-hidden />
      </button>
    </div>
  );
}
