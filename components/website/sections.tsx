import { ArrowRight } from "lucide-react";
import { CmsImage, CmsPicture } from "@/components/shared/cms-image";
import { HeadingText } from "@/components/shared/heading-text";
import { Icon } from "@/components/shared/icon";
import { SmartLink } from "@/components/shared/smart-link";
import type { Banner, Benefit, Industry, Product, Section, Step, Testimonial, Trust } from "@/lib/content/types";
import { Reveal } from "./motion";
import { ProductCarousel } from "./product-carousel";
import { Scroller } from "./scroller";
import { StepCards } from "./steps";
import { TestimonialCarousel } from "./testimonial-carousel";

const background = (s: Section) => (s.background === "default" ? "" : `bg-sel-${s.background}`);
const count = (n: number) => ({ "--n": n }) as React.CSSProperties;

function SectionHead({ section }: { section: Section }) {
  return (
    <Reveal className="section-head">
      {section.eyebrow && <p className="eyebrow">{section.eyebrow}</p>}
      {section.heading && <h2 className="serif"><HeadingText text={section.heading} highlight={section.highlight} className="gold-ink" /></h2>}
      {section.description && <p className="lead">{section.description}</p>}
      {section.ctaLabel && section.ctaUrl && (
        <SmartLink href={section.ctaUrl} className="favorites arrow-link">{section.ctaLabel} <ArrowRight aria-hidden /></SmartLink>
      )}
    </Reveal>
  );
}

export function TrustSection({ section, items }: { section: Section; items: Trust[] }) {
  if (!items.length) return null;
  return (
    <section className={`trust ${background(section)}`} aria-label="Why businesses choose us">
      <ul style={count(Math.min(items.length, 4))}>
        {items.map((t, i) => (
          <Reveal as="li" key={t.id} delay={i * 0.07} y={10}>
            <Icon name={t.icon} gold />
            <span>{t.label}</span>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

export function ProductsSection({ section, products, linkLabel }: { section: Section; products: Product[]; linkLabel: string }) {
  if (!products.length) return null;
  return (
    <section id="products" className={`products ${background(section)}`}>
      <SectionHead section={section} />
      <Reveal delay={0.08}><ProductCarousel products={products} linkLabel={linkLabel} /></Reveal>
    </section>
  );
}

export function WhySection({ section, benefits }: { section: Section; benefits: Benefit[] }) {
  return (
    <section id="why-nirusha" className="why">
      <Reveal className="why-card" y={20}>
        <svg className="why-shape" viewBox="0 0 960 121" preserveAspectRatio="none" aria-hidden>
          <defs>
            <linearGradient id="why-gold" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0" stopColor="#f3d290" /><stop offset=".55" stopColor="#d5a44e" /><stop offset="1" stopColor="#9c6f2c" />
            </linearGradient>
          </defs>
          <path d="M0 0H310C348 0 360 22 368 52C376 84 384 112 404 121H0Z" fill="url(#why-gold)" />
          <path d="M0 0H298C334 0 348 22 356 52C364 84 372 110 388 121H0Z" fill="#17130f" />
        </svg>
        <div className="why-dark">
          {section.eyebrow && <p className="kicker">{section.eyebrow}</p>}
          <h2 className="serif"><HeadingText text={section.heading} highlight={section.highlight} /></h2>
          {section.description && <p className="text">{section.description}</p>}
          {section.ctaLabel && section.ctaUrl && (
            <SmartLink href={section.ctaUrl} className="btn btn-gold">{section.ctaLabel} <ArrowRight aria-hidden /></SmartLink>
          )}
        </div>
        {section.decorImage && <CmsImage media={section.decorImage} fill={false} alt="" sizes="160px" className="why-leaf" />}
        {benefits.length > 0 && (
          <ul className="why-list">
            {benefits.slice(0, 4).map((b, i) => (
              <Reveal as="li" key={b.id} delay={0.1 + i * 0.09}>
                <Icon name={b.icon} gold />
                <div>
                  <h3>{b.label}</h3>
                  {b.description && <p>{b.description}</p>}
                </div>
              </Reveal>
            ))}
          </ul>
        )}
      </Reveal>
    </section>
  );
}

/** Keeps "&" at the end of the first line, as in the design ("Hotels & / Hospitality"). */
function twoLines(name: string) {
  const at = name.includes(", ") && !name.startsWith("Schools") ? name.indexOf(", ") + 1 : name.lastIndexOf(" & ") + 2;
  return at > 2 ? <>{name.slice(0, at)}<br />{name.slice(at)}</> : name;
}

export function IndustryCard({ industry, sizes }: { industry: Industry; sizes: string }) {
  const content = (
    <>
      <div className="pic absolute inset-0"><CmsImage media={industry.image} sizes={sizes} alt="" /></div>
      <div className="label"><Icon name={industry.icon} /><span>{twoLines(industry.name)}</span></div>
    </>
  );
  return industry.detailPage ? (
    <SmartLink href={`/industries/${industry.slug}`} className="ind">{content}</SmartLink>
  ) : (
    <div className="ind">{content}</div>
  );
}

export function IndustriesSection({ section, industries }: { section: Section; industries: Industry[] }) {
  if (!industries.length) return null;
  return (
    <section id="industries" className={`industries ${background(section)}`}>
      <SectionHead section={section} />
      <Scroller label="Industries" listClassName="ind-grid" moreHref="/industries">
        {industries.map((x, i) => (
          <Reveal as="li" key={x.id} delay={Math.min(i, 6) * 0.06}>
            <IndustryCard industry={x} sizes="(min-width: 1024px) 16vw, 50vw" />
            {x.shortDescription && <p className="ind-text">{x.shortDescription}</p>}
          </Reveal>
        ))}
      </Scroller>
    </section>
  );
}

export function ProcessSection({ section, steps }: { section: Section; steps: Step[] }) {
  if (!steps.length) return null;
  return (
    <section id="how-we-work" className={`process ${background(section)}`}>
      <SectionHead section={section} />
      <StepCards steps={steps} numbered />
    </section>
  );
}

export function CtaSection({ section, banner }: { section?: Section; banner: Banner }) {
  return (
    <section className="cta">
      <svg className="cta-curve" viewBox="0 0 358 26" preserveAspectRatio="none" aria-hidden>
        <path d="M0 0C10 16 34 24 80 24H290C326 24 346 14 358 4V26H0Z" fill="#131210" />
        <path d="M0 4C14 20 40 25 84 24M280 24C322 23 344 12 358 0" fill="none" stroke="#c5a15b" strokeWidth=".9" />
      </svg>
      {section?.decorImage && <CmsImage media={section.decorImage} fill={false} alt="" sizes="160px" className="cta-leaf" />}
      <svg className="cta-lines" viewBox="0 0 350 52" preserveAspectRatio="none" aria-hidden>
        <path d="M0 52C50 44 70 24 130 30C190 36 190 50 240 46C290 42 310 30 350 26" fill="none" stroke="#c5a15b" strokeWidth="1" opacity=".7" />
        <path d="M14 52C60 40 90 34 140 40C190 46 220 52 350 40" fill="none" stroke="#c5a15b" strokeWidth=".8" opacity=".4" />
      </svg>
      {banner.image && (
        <div className="cta-art" style={{ opacity: 1 - banner.overlayOpacity / 100 }}>
          <CmsPicture desktop={banner.image} mobile={banner.mobileImage} breakpoint={1024} position={banner.imagePosition === "focal" ? undefined : `${banner.imagePosition} center`} alt="" sizes="(min-width: 1024px) 30vw, 60vw" />
        </div>
      )}
      <Reveal className="cta-text">
        <div className="cta-copy">
          <h2 className="serif"><HeadingText text={banner.title} highlight={banner.highlight} /></h2>
          {(banner.description || banner.subtitle) && <p>{banner.description || banner.subtitle}</p>}
        </div>
        <div className="cta-actions">
          {banner.ctaLabel && banner.ctaUrl && (
            <SmartLink href={banner.ctaUrl} className="btn btn-gold">{banner.ctaLabel} <ArrowRight aria-hidden /></SmartLink>
          )}
          {banner.secondaryCtaLabel && banner.secondaryCtaUrl && (
            <SmartLink href={banner.secondaryCtaUrl} className="btn btn-outline">{banner.secondaryCtaLabel} <ArrowRight aria-hidden /></SmartLink>
          )}
        </div>
      </Reveal>
    </section>
  );
}

export function PromotionsSection({ banners }: { banners: Banner[] }) {
  if (!banners.length) return null;
  return (
    <section className={`promos ${banners.length > 1 ? "two" : ""}`} aria-label="Promotions">
      {banners.map((b) => (
        <Reveal key={b.id} className={`promo ${b.textColor === "DARK" ? "dark" : ""}`}>
          <CmsPicture desktop={b.image} mobile={b.mobileImage} position={b.imagePosition === "focal" ? undefined : `${b.imagePosition} center`} alt="" />
          <div className="shade" style={{ opacity: b.overlayOpacity / 100 }} />
          {b.foregroundImage && (
            <div className="absolute inset-y-[8%] right-[4%] w-2/5"><CmsImage media={b.foregroundImage} sizes="40vw" style={{ objectFit: "contain", objectPosition: "right bottom" }} /></div>
          )}
          <div className="copy">
            {b.eyebrow && <p className="mb-2 text-xs font-semibold tracking-[0.18em] uppercase">{b.eyebrow}</p>}
            <h2 className="serif"><HeadingText text={b.title} highlight={b.highlight} className={b.textColor === "DARK" ? "gold-ink" : "gold-text"} /></h2>
            {b.subtitle && <p className="mt-1.5 text-lg">{b.subtitle}</p>}
            {b.description && <p className="mt-2 text-[15px] leading-relaxed whitespace-pre-line">{b.description}</p>}
            <div className="mt-5 flex flex-wrap gap-3 empty:hidden">
              {b.ctaLabel && b.ctaUrl && <SmartLink href={b.ctaUrl} className="btn btn-gold btn-md">{b.ctaLabel} <ArrowRight aria-hidden /></SmartLink>}
              {b.secondaryCtaLabel && b.secondaryCtaUrl && <SmartLink href={b.secondaryCtaUrl} className="btn btn-outline btn-md">{b.secondaryCtaLabel}</SmartLink>}
            </div>
          </div>
        </Reveal>
      ))}
    </section>
  );
}

export function TestimonialsSection({ section, items }: { section: Section; items: Testimonial[] }) {
  if (!items.length) return null;
  return (
    <section className={`quotes ${background(section)}`}>
      {section.decorImage && <div className="quotes-left" aria-hidden><CmsImage media={section.decorImage} alt="" sizes="25vw" /></div>}
      {section.image && <div className="quotes-right" aria-hidden><CmsImage media={section.image} alt="" sizes="25vw" /></div>}
      <SectionHead section={section} />
      <Reveal delay={0.08}><TestimonialCarousel items={items} /></Reveal>
    </section>
  );
}

export function AboutSection({ section }: { section: Section }) {
  return (
    <section id="about-nirusha" className={`about ${background(section)}`}>
      {section.image && <div className="about-photo"><CmsImage media={section.image} sizes="(min-width: 1024px) 50vw, 100vw" /></div>}
      {section.decorImage && <CmsImage media={section.decorImage} fill={false} alt="" sizes="120px" className="about-leaf" />}
      <Reveal className="about-text">
        {section.eyebrow && <p className="eyebrow">{section.eyebrow}</p>}
        {section.heading && <h2 className="serif"><HeadingText text={section.heading} highlight={section.highlight} className="gold-ink" /></h2>}
        {section.description && <p className="text">{section.description}</p>}
        {section.ctaLabel && section.ctaUrl && (
          <SmartLink href={section.ctaUrl} className="btn btn-gold">{section.ctaLabel} <ArrowRight aria-hidden /></SmartLink>
        )}
      </Reveal>
    </section>
  );
}
