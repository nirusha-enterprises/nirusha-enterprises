"use client";

import { AnimatePresence, m } from "framer-motion";
import { ArrowDown, ArrowRight, ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";
import { CmsImage, CmsPicture } from "@/components/shared/cms-image";
import { HeadingText } from "@/components/shared/heading-text";
import { SmartLink } from "@/components/shared/smart-link";
import type { Banner } from "@/lib/content/types";

const ease = [0.22, 0.8, 0.3, 1] as const;
const item = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.65, ease } } };

const position = (b: Banner) => (b.imagePosition === "focal" ? undefined : `${b.imagePosition} center`);

export function Hero({ banners }: { banners: Banner[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const many = banners.length > 1;

  useEffect(() => {
    if (!many || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % banners.length), 7000);
    return () => clearInterval(timer);
  }, [many, paused, banners.length]);

  const b = banners[index % banners.length];
  const Title = index === 0 ? m.h1 : m.h2;

  return (
    <section
      className={`hero ${b.textColor === "DARK" ? "dark-text" : "light-text"} align-${b.textAlign.toLowerCase()}`}
      aria-label={many ? "Highlights" : undefined}
      style={{ "--ar": b.image ? b.image.width / b.image.height : 3 } as React.CSSProperties}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <AnimatePresence initial={false}>
        <m.div key={b.id} className="hero-media" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>
          <m.div className="hero-media" initial={{ scale: 1.035 }} animate={{ scale: 1 }} transition={{ duration: 6, ease: "easeOut" }}>
            <CmsPicture desktop={b.image} mobile={b.mobileImage} position={position(b)} eager={index === 0} />
          </m.div>
          <div className="hero-shade" style={{ opacity: b.overlayOpacity / 100 }} />
          {b.foregroundImage && (
            <div className="hero-front"><CmsImage media={b.foregroundImage} sizes="45vw" style={{ objectFit: "contain", objectPosition: "bottom right" }} /></div>
          )}
        </m.div>
      </AnimatePresence>

      <m.div
        key={`text-${b.id}`}
        className="hero-text"
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.09, delayChildren: 0.08 } } }}
      >
        {b.eyebrow && <m.p data-reveal="" variants={item} className="eyebrow">{b.eyebrow}</m.p>}
        <Title data-reveal="" variants={item} className={`h1 serif ${b.title.replace(/\s+/g, " ").length > 40 ? "long" : ""}`}><HeadingText text={b.title} highlight={b.highlight} /></Title>
        {b.subtitle && <m.p data-reveal="" variants={item} className="sub">{b.subtitle}</m.p>}
        {b.description && <m.p data-reveal="" variants={item} className="desc">{b.description}</m.p>}
        {((b.ctaLabel && b.ctaUrl) || (b.secondaryCtaLabel && b.secondaryCtaUrl)) && (
          <m.div data-reveal="" variants={item} className="actions">
            {b.ctaLabel && b.ctaUrl && <SmartLink href={b.ctaUrl} className="btn btn-gold">{b.ctaLabel} <ArrowRight aria-hidden /></SmartLink>}
            {b.secondaryCtaLabel && b.secondaryCtaUrl && (
              <SmartLink href={b.secondaryCtaUrl} className="btn btn-outline">
                {b.secondaryCtaLabel} {b.secondaryCtaUrl.includes("#") ? <ArrowDown aria-hidden className="down" /> : <ArrowRight aria-hidden />}
              </SmartLink>
            )}
          </m.div>
        )}
      </m.div>

      <svg className="hero-curve" viewBox="0 0 1024 74" preserveAspectRatio="none" aria-hidden>
        <path d="M0 8C300 96 724 96 1024 0V74H0Z" fill="#fbf0e2" />
        <path d="M0 8C300 96 724 96 1024 0" fill="none" stroke="url(#hero-gold)" strokeWidth="2.4" vectorEffect="non-scaling-stroke" />
        <path d="M0 22C320 92 700 92 1024 14" fill="none" stroke="#d5a44e" strokeOpacity=".35" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <defs>
          <linearGradient id="hero-gold" x1="0" x2="1">
            <stop offset="0" stopColor="#b8873a" /><stop offset=".5" stopColor="#f0cf8c" /><stop offset="1" stopColor="#c99a4c" />
          </linearGradient>
        </defs>
      </svg>
      <a href="#products" className="scroll-cue" aria-label="Scroll to products">
        <span className="ring"><ChevronDown aria-hidden /></span>
        <span>Scroll to Explore</span>
      </a>

      {many && (
        <div className="hero-dots">
          {banners.map((x, i) => (
            <button key={x.id} type="button" className="dot" aria-label={`Show slide ${i + 1}`} aria-current={i === index} onClick={() => setIndex(i)} />
          ))}
        </div>
      )}
    </section>
  );
}
