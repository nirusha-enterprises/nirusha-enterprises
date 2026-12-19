import "server-only";
import { getBanners, getPage } from "./public";

/** Page text plus the section banner currently assigned to it, if any. */
export async function getPageWithBanner(key: string) {
  const [page, banners] = await Promise.all([getPage(key), getBanners("SECTION")]);
  return { page, banner: banners.find((b) => b.pageKey === key) };
}
