import type { Metadata } from "next";
import { Hero } from "@/components/website/hero";
import { AboutSection, CtaSection, IndustriesSection, ProcessSection, ProductsSection, PromotionsSection, TestimonialsSection, TrustSection, WhySection } from "@/components/website/sections";
import {
  getBanners, getBenefits, getFooter, getIndustries, getPageBanners, getProducts, getSections, getSite, getSteps, getTestimonials, getTrust,
} from "@/lib/content/public";
import type { Section } from "@/lib/content/types";
import { pageMetadata, SITE_URL } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [site, banners] = await Promise.all([getSite(), getBanners("HERO")]);
  return pageMetadata("home", { title: site?.siteName ?? "", description: banners[0]?.description, image: banners[0]?.image });
}

export default async function HomePage() {
  const [sections, hero, cta, promos, trust, products, benefits, industries, testimonials, steps, site, footer] = await Promise.all([
    getSections(), getBanners("HERO"), getPageBanners("home", "FINAL_CTA"), getPageBanners("home", "SEASONAL", "PROMOTIONAL"), getTrust(), getProducts(),
    getBenefits(), getIndustries(), getTestimonials(), getSteps("home"), getSite(), getFooter(),
  ]);

  const render = (s: Section) => {
    switch (s.type) {
      case "HERO": return hero.length > 0 && <Hero key={s.id} banners={hero} />;
      case "TRUST": return <TrustSection key={s.id} section={s} items={trust} />;
      case "PRODUCTS": return <ProductsSection key={s.id} section={s} products={products} linkLabel={site?.viewDetailsLabel || "View Details"} />;
      case "WHY": return <WhySection key={s.id} section={s} benefits={benefits} />;
      case "INDUSTRIES": return <IndustriesSection key={s.id} section={s} industries={industries} />;
      case "PROCESS": return <ProcessSection key={s.id} section={s} steps={steps} />;
      case "CTA": return cta.length > 0 && <CtaSection key={s.id} section={s} banner={cta[0]} />;
      case "PROMOTIONS": return <PromotionsSection key={s.id} banners={promos} />;
      case "TESTIMONIALS": return <TestimonialsSection key={s.id} section={s} items={testimonials} />;
      case "ABOUT": return <AboutSection key={s.id} section={s} />;
    }
  };

  // Structured data contains only what the administrator has actually entered.
  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site?.siteName,
    url: SITE_URL,
    logo: site?.headerLogo ? SITE_URL + site.headerLogo.url : undefined,
    email: site?.email || undefined,
    telephone: site?.phone || undefined,
    address: site?.address || undefined,
    sameAs: [footer?.facebookUrl, footer?.instagramUrl, footer?.youtubeUrl, footer?.linkedinUrl].filter(Boolean),
  };

  return (
    <>
      <div className="header-space lg:hidden" />
      {sections.map(render)}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organization).replace(/</g, "\\u003c") }} />
    </>
  );
}
