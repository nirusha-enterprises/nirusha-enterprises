import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { RichText } from "@/components/shared/rich-text";
import { getPageWithBanner } from "@/lib/content/page-data";
import { getProducts, getSite } from "@/lib/content/public";
import { interestLabel } from "@/lib/validation/forms";
import { EnquiryForm } from "./enquiry-form";
import { heroProps, PageHero } from "./page-hero";

export type ContactQuery = Promise<{ product?: string; interest?: string }>;

/** Shared by Contact and Get a Quote. Links can preselect the form: ?interest=bulk&product=napkins */
export async function ContactPage({ pageKey, fallback, searchParams, interest }: { pageKey: string; fallback: string; searchParams: ContactQuery; interest?: string }) {
  const [{ page, banner }, products, site, query] = await Promise.all([getPageWithBanner(pageKey), getProducts(), getSite(), searchParams]);
  const digits = (v: string) => v.replace(/[^\d+]/g, "");
  const details = [
    site?.phone && { icon: Phone, label: "Phone", text: site.phone, href: `tel:${digits(site.phone)}` },
    site?.address && { icon: MapPin, label: "Address", text: site.address },
    site?.email && { icon: Mail, label: "Email", text: site.email, href: `mailto:${site.email}` },
    site?.whatsapp && { icon: MessageCircle, label: "WhatsApp", text: site.whatsapp, href: `https://wa.me/${digits(site.whatsapp).replace("+", "")}` },
    site?.businessHours && { icon: Clock, label: "Business hours", text: site.businessHours },
  ].filter((d): d is { icon: typeof Phone; label: string; text: string; href?: string } => Boolean(d));
  const aside = details.length > 0 || site?.companyInfo || page?.body;
  return (
    <>
      <PageHero {...heroProps(page, fallback, banner)} />
      <div className={`wrap grid gap-12 py-12 lg:py-16 ${aside ? "lg:grid-cols-[1.5fr_1fr]" : "max-w-[900px]"}`}>
        <div>
          <h2 className="serif mb-6 text-[clamp(24px,2.6vw,34px)] leading-tight">TELL US WHAT’S ON YOUR MIND.</h2>
          <EnquiryForm
            interest={interestLabel(query.interest) ?? interestLabel(interest)}
            product={products.find((p) => p.slug === query.product)?.name}
            success={site?.enquirySuccess ?? ""}
          />
        </div>
        {aside && (
          <aside className="space-y-7">
            <RichText html={page?.body ?? ""} className="leading-relaxed" />
            {details.length > 0 && (
              <>
                <h2 className="serif text-2xl">CONTACT INFORMATION</h2>
                <dl className="space-y-5">
                  {details.map((d) => (
                    <div key={d.label} className="flex gap-4">
                      <d.icon aria-hidden className="mt-1 size-5 shrink-0 text-gold-deep" />
                      <div>
                        <dt className="text-sm text-muted">{d.label}</dt>
                        <dd className="whitespace-pre-line">{d.href ? <a href={d.href} className="underline-offset-4 hover:underline">{d.text}</a> : d.text}</dd>
                      </div>
                    </div>
                  ))}
                </dl>
              </>
            )}
            <RichText html={site?.companyInfo ?? ""} className="text-[15px] text-muted" />
          </aside>
        )}
      </div>
    </>
  );
}
