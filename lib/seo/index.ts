import type { Metadata } from "next";
import { getSeo, getSite, isPreview } from "@/lib/content/public";
import type { Media } from "@/lib/content/types";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
export const absolute = (path: string) => (/^https?:/.test(path) ? path : `${SITE_URL}${path === "/" ? "" : path}`);

type SeoInput = {
  title: string;
  description?: string;
  path: string;
  image?: Media | null;
  canonical?: string;
  noIndex?: boolean;
  type?: "website" | "article";
};

export async function buildMetadata(input: SeoInput): Promise<Metadata> {
  const site = await getSite();
  const siteName = site?.siteName ?? "Nirusha Enterprises";
  const title = input.title.includes(siteName) ? input.title : `${input.title} | ${siteName}`;
  const url = absolute(input.canonical || input.path);
  const hidden = input.noIndex || (await isPreview());
  return {
    title,
    description: input.description || undefined,
    alternates: { canonical: url },
    robots: hidden ? { index: false, follow: !input.noIndex } : undefined,
    openGraph: {
      title,
      description: input.description || undefined,
      url,
      siteName,
      type: input.type ?? "website",
      images: input.image
        ? [{ url: absolute(input.image.url), width: input.image.width, height: input.image.height, alt: input.image.alt }]
        : undefined,
    },
    twitter: { card: input.image ? "summary_large_image" : "summary" },
  };
}

/** Metadata for a main page, from its SEO entry with sensible fallbacks. */
export async function pageMetadata(pageKey: string, fallback: { title: string; description?: string; image?: Media | null }) {
  const seo = await getSeo(pageKey);
  return buildMetadata({
    title: seo?.seoTitle || fallback.title,
    description: seo?.seoDescription || fallback.description,
    path: pageKey === "home" ? "/" : `/${pageKey}`,
    image: seo?.ogImage ?? fallback.image,
    canonical: seo?.canonicalUrl,
    noIndex: seo?.noIndex,
  });
}
