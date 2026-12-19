"use client";

import { AnimatePresence, m } from "framer-motion";
import { Plus } from "lucide-react";
import { useState, type ReactNode } from "react";

export function FaqAccordion({ items }: { items: { id: string; question: string; answer: ReactNode }[] }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <ul className="border-t border-[var(--line)]">
      {items.map((f) => {
        const isOpen = open === f.id;
        return (
          <li key={f.id} className="border-b border-[var(--line)]">
            <h3>
              <button
                type="button"
                id={`q-${f.id}`}
                aria-expanded={isOpen}
                aria-controls={`a-${f.id}`}
                onClick={() => setOpen(isOpen ? null : f.id)}
                className="flex w-full items-center justify-between gap-6 py-5 text-left text-[17px] font-medium hover:text-gold-deep"
              >
                {f.question}
                <Plus aria-hidden className={`size-5 shrink-0 text-gold-deep transition-transform duration-300 ${isOpen ? "rotate-45" : ""}`} />
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <m.div
                  id={`a-${f.id}`}
                  role="region"
                  aria-labelledby={`q-${f.id}`}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.35 }}
                  className="overflow-hidden"
                >
                  <div className="max-w-[70ch] pb-6 leading-relaxed text-muted">{f.answer}</div>
                </m.div>
              )}
            </AnimatePresence>
          </li>
        );
      })}
    </ul>
  );
}
