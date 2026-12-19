import { GoldDefs } from "@/components/shared/icon";
import { Footer } from "@/components/website/footer";
import { Header } from "@/components/website/header";
import { MotionRoot } from "@/components/website/motion";
import { getFooter, getNavigation, getSite, isPreview } from "@/lib/content/public";
import "./website.css";

/** Pages are static and refreshed on every publish; the 60 s interval lets scheduled banners start and end on time. */
export const revalidate = 60;

export default async function WebsiteLayout({ children }: { children: React.ReactNode }) {
  const [site, footer, header, quick, support, legal, preview] = await Promise.all([
    getSite(), getFooter(), getNavigation("HEADER"), getNavigation("FOOTER_QUICK"), getNavigation("FOOTER_SUPPORT"),
    getNavigation("FOOTER_LEGAL"), isPreview(),
  ]);
  const name = site?.siteName ?? "";
  return (
    <div className="site">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded focus:bg-charcoal focus:px-4 focus:py-2 focus:text-white">Skip to content</a>
      <noscript><style>{`[data-reveal]{opacity:1!important;transform:none!important}`}</style></noscript>
      <GoldDefs />
      <MotionRoot>
        {site && (
          <Header siteName={name} logo={site.headerLogo} mobileLogo={site.mobileLogo} nav={header} ctaLabel={site.headerCtaLabel} ctaUrl={site.headerCtaUrl} />
        )}
        <main id="main">{children}</main>
        {footer && <Footer footer={footer} siteName={name} quick={quick} support={support} legal={legal} />}
      </MotionRoot>
      {preview && (
        <div className="fixed bottom-4 left-1/2 z-[70] flex -translate-x-1/2 items-center gap-4 rounded-full bg-charcoal py-2 pr-2 pl-5 text-sm whitespace-nowrap text-white shadow-2xl ring-1 ring-gold">
          <span>Preview: includes unpublished drafts</span>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- route handler, needs a full request */}
          <a href="/api/preview?exit=1" className="rounded-full bg-gold-light px-3.5 py-1.5 font-semibold text-charcoal">Exit</a>
        </div>
      )}
    </div>
  );
}
