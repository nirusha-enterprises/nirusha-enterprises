import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { CmsPicture } from "@/components/shared/cms-image";
import { HeadingText } from "@/components/shared/heading-text";
import { SmartLink } from "@/components/shared/smart-link";
import type { Banner, Media } from "@/lib/content/types";
import { Reveal } from "./motion";

type Props = {
  eyebrow?: string;
  heading: string;
  highlight?: string;
  intro?: string;
  image?: Media | null;
  mobileImage?: Media | null;
  overlay?: number;
  cta?: { label: string; url: string };
  crumbs?: { label: string; href?: string }[];
};

/** Header of every inner page. Includes the space taken by the fixed site header. */
export function PageHero({ eyebrow, heading, highlight, intro, image, mobileImage, overlay = 100, cta, crumbs }: Props) {
  return (
    <>
      <div className="header-space" />
      <div className={`page-hero ${image ? "with-image" : ""}`}>
        {image && <CmsPicture desktop={image} mobile={mobileImage} eager alt="" />}
        {image && <div className="shade" style={{ opacity: overlay / 100 }} />}
        <div className="wrap inner">
          {crumbs && (
            <nav aria-label="Breadcrumb" className="mb-6 text-sm opacity-80">
              <ol className="flex flex-wrap gap-x-2">
                {crumbs.map((c, i) => (
                  <li key={i} className="flex gap-2">
                    {i > 0 && <span aria-hidden>/</span>}
                    {c.href ? <Link href={c.href} className="underline-offset-4 hover:underline">{c.label}</Link> : <span aria-current="page">{c.label}</span>}
                  </li>
                ))}
              </ol>
            </nav>
          )}
          <Reveal>
            {eyebrow && <p className={`mb-3 text-[13px] font-semibold tracking-[0.18em] uppercase ${image ? "text-gold-light" : "text-gold-deep"}`}>{eyebrow}</p>}
            <h1 className="serif"><HeadingText text={heading} highlight={highlight} /></h1>
            {intro && <p className={`mt-5 max-w-[62ch] text-lg leading-relaxed whitespace-pre-line ${image ? "text-white/90" : "text-muted"}`}>{intro}</p>}
            {cta?.label && cta.url && <SmartLink href={cta.url} className="btn btn-gold btn-md mt-7">{cta.label} <ArrowRight aria-hidden /></SmartLink>}
          </Reveal>
        </div>
      </div>
    </>
  );
}

/** Page content, unless a "section banner" has been scheduled for that page, which then takes over the header. */
export function heroProps(page: { eyebrow: string; heading: string; highlight: string; intro: string } | null, fallback: string, banner?: Banner): Props {
  if (banner)
    return {
      eyebrow: banner.eyebrow, heading: banner.title || fallback, highlight: banner.highlight, intro: banner.description || banner.subtitle,
      image: banner.image, mobileImage: banner.mobileImage, overlay: banner.overlayOpacity, cta: { label: banner.ctaLabel, url: banner.ctaUrl },
    };
  return { eyebrow: page?.eyebrow, heading: page?.heading ?? fallback, highlight: page?.highlight, intro: page?.intro };
}
