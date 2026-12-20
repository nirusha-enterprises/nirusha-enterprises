import Image from "next/image";
import Link from "next/link";
import { CmsImage } from "@/components/shared/cms-image";
import { SmartLink } from "@/components/shared/smart-link";
import { SocialIcon, type SocialName } from "@/components/shared/social-icons";
import type { Footer as FooterData, NavNode } from "@/lib/content/types";
import { NewsletterForm } from "./newsletter-form";

const SOCIAL: { name: SocialName; label: string; field: "facebookUrl" | "instagramUrl" | "youtubeUrl" | "linkedinUrl" }[] = [
  { name: "facebook", label: "Facebook", field: "facebookUrl" },
  { name: "instagram", label: "Instagram", field: "instagramUrl" },
  { name: "youtube", label: "YouTube", field: "youtubeUrl" },
  { name: "linkedin", label: "LinkedIn", field: "linkedinUrl" },
];

function LinkColumn({ heading, links }: { heading: string; links: NavNode[] }) {
  if (!links.length) return <div />;
  return (
    <nav aria-label={heading}>
      <h2>{heading}</h2>
      <ul className="links">
        {links.map((l) => <li key={l.id}><SmartLink href={l.url} newTab={l.newTab}>{l.label}</SmartLink></li>)}
      </ul>
    </nav>
  );
}

export function Footer({ footer, siteName, quick, support, legal }: { footer: FooterData; siteName: string; quick: NavNode[]; support: NavNode[]; legal: NavNode[] }) {
  return (
    <footer className="footer">
      {footer.decorImage && <CmsImage media={footer.decorImage} fill={false} alt="" sizes="160px" className="footer-leaf" />}
      {footer.decorImage && <CmsImage media={footer.decorImage} fill={false} alt="" sizes="160px" className="footer-leaf left" />}
      <div className="footer-grid">
        <div className="brand">
          <Link href="/" className="logo inline-block" aria-label={`${siteName} – home`}>
            {footer.logo ? (
              <Image src={footer.logo.url} alt={footer.logo.alt || siteName} width={footer.logo.width} height={footer.logo.height} sizes="220px" />
            ) : <span className="serif text-xl">{siteName}</span>}
          </Link>
          {footer.description && <p>{footer.description}</p>}
        </div>
        <LinkColumn heading={footer.quickLinksHeading} links={quick} />
        <LinkColumn heading={footer.supportHeading} links={support} />
        <div>
          <h2>{footer.socialHeading}</h2>
          <div className="social">
            {SOCIAL.map(({ name, label, field }) =>
              footer[field] ? (
                <a key={name} href={footer[field]} target="_blank" rel="noopener noreferrer" aria-label={label}><SocialIcon name={name} /></a>
              ) : (
                // No address in the CMS yet: shown as part of the design, but not offered as a link.
                <span key={name} aria-hidden><SocialIcon name={name} /></span>
              ),
            )}
          </div>
        </div>
        <div className="news">
          <h2 id="newsletter-heading">{footer.newsletterHeading}</h2>
          <NewsletterForm placeholder={footer.newsletterPlaceholder} consent={footer.newsletterConsent} success={footer.newsletterSuccess} />
        </div>
      </div>
      <div className="footer-bottom">
        <p>{footer.copyright}</p>
        {legal.length > 0 && (
          <ul aria-label="Legal">{legal.map((l) => <li key={l.id}><SmartLink href={l.url} newTab={l.newTab}>{l.label}</SmartLink></li>)}</ul>
        )}
      </div>
    </footer>
  );
}
