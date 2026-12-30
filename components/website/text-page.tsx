import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { CmsImage } from "@/components/shared/cms-image";
import { RichText } from "@/components/shared/rich-text";
import { SmartLink } from "@/components/shared/smart-link";
import { STEP_GROUPS, SUBPAGES } from "@/lib/content/collections";
import { getPage, getSteps } from "@/lib/content/public";
import type { Page } from "@/lib/content/types";
import { heroProps, PageHero } from "./page-hero";
import { StepCards } from "./steps";

/** Layout for pages that are mostly text: the pages below About and Partner With Us, legal pages and any page added in the CMS. */
export async function TextPage({ page }: { page: Page }) {
  const group = STEP_GROUPS.find((g) => g.page === page.key);
  const steps = group ? await getSteps(group.value) : [];
  const parentKey = Object.keys(SUBPAGES).find((k) => SUBPAGES[k].includes(page.key));
  const parent = parentKey ? await getPage(parentKey) : null;
  const buttons = [
    { label: page.ctaLabel, url: page.ctaUrl, style: "btn-gold" },
    { label: page.secondaryCtaLabel, url: page.secondaryCtaUrl, style: "btn-outline" },
  ].filter((b) => b.label && b.url);
  return (
    <>
      <PageHero {...heroProps(page, page.title)} crumbs={parent ? [{ label: parent.title, href: `/${parent.key}` }, { label: page.title }] : undefined} />
      <div className="wrap py-12 lg:py-16">
        {page.image && <div className="relative mb-10 aspect-[21/9] overflow-hidden rounded-xl"><CmsImage media={page.image} sizes="(min-width: 1240px) 1140px, 100vw" /></div>}
        {page.body && <RichText html={page.body} className="max-w-[72ch] text-[17px] leading-relaxed" />}
        {group && steps.length > 0 && (
          <section className={page.body ? "mt-12" : ""}>
            {group.heading && <h2 className="serif mb-7 text-[clamp(26px,3vw,38px)] leading-tight">{group.heading}</h2>}
            <StepCards steps={steps} numbered={group.numbered} />
          </section>
        )}
        {!page.body && !steps.length && !buttons.length && (
          <p className="max-w-[60ch] text-lg text-muted">
            Details for this page are being prepared. Please <Link href="/contact" className="text-gold-deep underline underline-offset-4">contact us</Link> and we will answer your question directly.
          </p>
        )}
        {buttons.length > 0 && (
          <div className={`flex flex-wrap gap-3 ${page.body || steps.length ? "mt-9" : ""}`}>
            {buttons.map((b) => <SmartLink key={b.label} href={b.url} className={`btn ${b.style} btn-md`}>{b.label} <ArrowRight aria-hidden /></SmartLink>)}
          </div>
        )}
      </div>
    </>
  );
}
