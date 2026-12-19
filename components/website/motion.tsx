"use client";

import { domAnimation, LazyMotion, m, MotionConfig } from "framer-motion";
import type { ReactNode } from "react";

const ease = [0.22, 0.8, 0.3, 1] as const;

/** Loads only the DOM animation features and honours the visitor's reduced-motion setting. */
export function MotionRoot({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.6, ease }}>{children}</MotionConfig>
    </LazyMotion>
  );
}

const tags = { div: m.div, li: m.li, section: m.section, h1: m.h1, p: m.p, ul: m.ul } as const;

type RevealProps = { children: ReactNode; className?: string; delay?: number; y?: number; as?: keyof typeof tags };

/** Fades content up once, when it scrolls into view. Only opacity and transform change, so nothing shifts. */
export function Reveal({ children, className, delay = 0, y = 16, as = "div" }: RevealProps) {
  const Tag = tags[as];
  return (
    <Tag
      data-reveal=""
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -6% 0px" }}
      transition={{ duration: 0.6, delay, ease }}
    >
      {children}
    </Tag>
  );
}
