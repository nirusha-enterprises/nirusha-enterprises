import { getPageBanners } from "@/lib/content/public";
import { CtaSection } from "./sections";

/** The closing call-to-action of an inner page, if one is published for it under Hero & Banners. */
export async function PageCta({ pageKey }: { pageKey: string }) {
  const [banner] = await getPageBanners(pageKey, "FINAL_CTA");
  return banner ? <CtaSection banner={banner} /> : null;
}
