import type { Metadata } from "next";
import { RichText } from "@/components/shared/rich-text";
import { FaqAccordion } from "@/components/website/faq-accordion";
import { PageCta } from "@/components/website/page-cta";
import { heroProps, PageHero } from "@/components/website/page-hero";
import { getPageWithBanner } from "@/lib/content/page-data";
import { getFaqs } from "@/lib/content/public";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { page } = await getPageWithBanner("faq");
  return pageMetadata("faq", { title: page?.title ?? "FAQ", description: page?.intro });
}

export default async function FaqPage() {
  const [{ page, banner }, faqs] = await Promise.all([getPageWithBanner("faq"), getFaqs()]);
  const groups = [...new Set(faqs.map((f) => f.category))];
  const schema = {
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
  };
  return (
    <>
      <PageHero {...heroProps(page, "Frequently asked questions", banner)} />
      <div className="wrap max-w-[920px] py-12 lg:py-16">
        {groups.map((g) => (
          <section key={g} className="mb-12 last:mb-0">
            {groups.length > 1 && <h2 className="serif mb-4 text-2xl">{g}</h2>}
            <FaqAccordion items={faqs.filter((f) => f.category === g).map((f) => ({ id: f.id, question: f.question, answer: <RichText html={f.answer} /> }))} />
          </section>
        ))}
      </div>
      <PageCta pageKey="faq" />
      {faqs.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />}
    </>
  );
}
