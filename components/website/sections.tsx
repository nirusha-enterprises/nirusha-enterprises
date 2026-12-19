import { ArrowRight } from "lucide-react";
import { CmsImage, CmsPicture } from "@/components/shared/cms-image";
import { HeadingText } from "@/components/shared/heading-text";
import { Icon } from "@/components/shared/icon";
import { SmartLink } from "@/components/shared/smart-link";
import type { Banner, Benefit, Industry, Product, Section, Testimonial, Trust } from "@/lib/content/types";
import { Reveal } from "./motion";
import { ProductCarousel } from "./product-carousel";

const background = (s: Section) => (s.background === "default" ? "" : `bg-sel-${s.background}`);
const count = (n: number) => ({ "--n": n }) as React.CSSProperties;

function SectionHead({ section, children }: { section: Section; children?: React.ReactNode }) {
  return (
    <Reveal className="section-head">
      {section.eyebrow && <p className="eyebrow">{section.eyebrow}</p>}
      {section.heading && <h2 className="serif"><HeadingText text={section.heading} highlight={section.highlight} className="gold-ink" /></h2>}
      {section.description && <p>{section.description}</p>}
      {children}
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
      <SectionHead section={section}>
        {section.ctaLabel && section.ctaUrl && (
          <SmartLink href={section.ctaUrl} className="favorites arrow-link">{section.ctaLabel} <ArrowRight aria-hidden /></SmartLink>
        )}
      </SectionHead>
      <Reveal delay={0.08}><ProductCarousel products={products} linkLabel={linkLabel} /></Reveal>
    </section>
  );
}

export function WhySection({ section, benefits }: { section: Section; benefits: Benefit[] }) {
  return (
    <section id="why-nirusha" className="why">
      {section.image && (
        <div className="why-photo max-lg:order-2"><CmsImage media={section.image} sizes="(min-width: 1024px) 25vw, 100vw" /></div>
      )}
      <svg className="why-shape" viewBox="0 0 1091 116" preserveAspectRatio="none" aria-hidden>
        <path d="M0 0C80 0 170 3.500 258 4.500C330 12 342 48 362 70C378 90 392 106 408 116H0Z" fill="#151411" />
        <g fill="none" stroke="#c5a15b" strokeWidth="1.100">
          <path d="M246 4C326 10 348 50 368 70C386 92 404 108 424 116" opacity=".9" />
          <path d="M300 4C344 22 348 56 372 78C390 98 420 110 440 116" opacity=".5" />
          <path d="M0 30C14 64 44 96 104 116" opacity=".8" />
          <path d="M0 52C24 84 62 104 128 116" opacity=".45" />
          <path d="M790 0C880 18 884 62 846 88C826 102 806 110 786 116" opacity=".65" />
          <path d="M812 0C900 26 892 70 852 96C838 106 824 112 812 116" opacity=".4" />
        </g>
      </svg>
      <Reveal className="why-dark">
        {section.eyebrow && <p className="kicker">{section.eyebrow}</p>}
        <h2 className="serif"><HeadingText text={section.heading} highlight={section.highlight} /></h2>
        {section.description && <p className="text">{section.description}</p>}
        {section.ctaLabel && section.ctaUrl && (
          <SmartLink href={section.ctaUrl} className="btn btn-gold">{section.ctaLabel} <ArrowRight aria-hidden /></SmartLink>
        )}
      </Reveal>
      {section.decorImage && <CmsImage media={section.decorImage} fill={false} alt="" sizes="160px" className="why-leaf" />}
      {benefits.length > 0 && (
        <ul className="why-list" style={count(Math.min(benefits.length, 4))}>
          {benefits.slice(0, 4).map((b, i) => (
            <Reveal as="li" key={b.id} delay={0.1 + i * 0.09}>
              <Icon name={b.icon} gold />
              <span>{b.label}</span>
            </Reveal>
          ))}
        </ul>
      )}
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
      <ul className="ind-grid">
        {industries.map((x, i) => (
          <Reveal as="li" key={x.id} delay={Math.min(i, 6) * 0.06}><IndustryCard industry={x} sizes="(min-width: 1024px) 16vw, 50vw" /></Reveal>
        ))}
      </ul>
    </section>
  );
}

export function CtaSection({ section, banner }: { section: Section; banner: Banner }) {
  return (
    <section className="cta">
      <svg className="cta-curve" viewBox="0 0 358 26" preserveAspectRatio="none" aria-hidden>
        <path d="M0 0C10 16 34 24 80 24H290C326 24 346 14 358 4V26H0Z" fill="#131210" />
        <path d="M0 4C14 20 40 25 84 24M280 24C322 23 344 12 358 0" fill="none" stroke="#c5a15b" strokeWidth=".9" />
      </svg>
      {section.decorImage && <CmsImage media={section.decorImage} fill={false} alt="" sizes="160px" className="cta-leaf" />}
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
        {banner.ctaLabel && banner.ctaUrl && (
          <SmartLink href={banner.ctaUrl} className="btn btn-gold">{banner.ctaLabel} <ArrowRight aria-hidden /></SmartLink>
        )}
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
      <SectionHead section={section} />
      <div className="wrap mt-7 flex flex-wrap justify-center gap-5">
        {items.map((t) => (
          <Reveal key={t.id} className="w-full max-w-md rounded-lg bg-[#f9f0ea] p-6 shadow-[var(--shadow-card)]">
            <blockquote className="serif text-lg leading-snug whitespace-pre-line">“{t.quote}”</blockquote>
            <div className="mt-4 flex items-center gap-3">
              {t.image && <div className="relative size-11 overflow-hidden rounded-full"><CmsImage media={t.image} sizes="44px" /></div>}
              <p className="text-sm"><strong className="font-semibold">{t.name}</strong>{t.company && <span className="block text-muted">{t.company}</span>}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
