"use client";

import { AnimatePresence, m } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useState } from "react";
import type { Testimonial } from "@/lib/content/types";

/** One quote at a time, with round previous/next buttons and dots. */
export function TestimonialCarousel({ items }: { items: Testimonial[] }) {
  const [index, setIndex] = useState(0);
  const go = (i: number) => setIndex((i + items.length) % items.length);
  const t = items[index];
  const many = items.length > 1;

  return (
    <div className="quote-stage" role="group" aria-roledescription="carousel" aria-label="Customer quotes">
      {many && (
        <button type="button" className="round-btn quote-btn" aria-label="Previous quote" onClick={() => go(index - 1)}><ArrowLeft aria-hidden /></button>
      )}
      <div className="quote-card" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <m.figure key={t.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.35 }}>
            <blockquote>“{t.quote}”</blockquote>
            <figcaption>— {t.name}{t.company && `, ${t.company}`}</figcaption>
          </m.figure>
        </AnimatePresence>
      </div>
      {many && (
        <button type="button" className="round-btn quote-btn" aria-label="Next quote" onClick={() => go(index + 1)}><ArrowRight aria-hidden /></button>
      )}
      {many && (
        <div className="quote-dots">
          {items.map((x, i) => (
            <button key={x.id} type="button" className="dot" aria-label={`Show quote ${i + 1}`} aria-current={i === index} onClick={() => go(i)} />
          ))}
        </div>
      )}
    </div>
  );
}
