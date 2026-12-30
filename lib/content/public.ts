import "server-only";
import { cache } from "react";
import { draftMode } from "next/headers";
import { Prisma, type MediaAsset } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { COLLECTIONS } from "./collections";
import { includeFor, rowToData, snapshotToData, table } from "./records";
import type {
  Banner, Benefit, Category, Faq, Footer, Industry, Media, NavItem, NavNode, Page, Post, Product, Section, SeoEntry, Site,
  Step, Testimonial, Trust,
} from "./types";

/** Preview needs both the draft cookie and a live admin session, so a leaked cookie alone shows nothing. */
export const isPreview = cache(async () => {
  if (!(await draftMode()).isEnabled) return false;
  return Boolean((await getCurrentUser())?.permissions.includes("content.edit"));
});

type AssetWithMobile = MediaAsset & { mobileVariant?: MediaAsset | null };

export function toMedia(asset: AssetWithMobile): Media {
  return {
    id: asset.id,
    url: `/media/${asset.storageKey}`,
    alt: asset.alt,
    width: asset.width,
    height: asset.height,
    focal: `${asset.focalX}% ${asset.focalY}%`,
    ...(asset.mobileVariant ? { mobile: toMedia(asset.mobileVariant) } : {}),
  };
}

/** Loads the published (or, in preview, the draft) rows of a collection with media resolved. */
const load = cache(async (key: string): Promise<unknown[]> => {
  const c = COLLECTIONS[key];
  const preview = await isPreview();
  const notArchived = c.singleton ? {} : { archivedAt: null };
  const rows = await table(c).findMany({
    where: preview ? notArchived : { ...notArchived, published: { not: Prisma.DbNull } },
    include: includeFor(c),
  });
  const items = rows.map((row) => ({
    ...(preview ? rowToData(c, row) : snapshotToData(c, row.published)),
    id: row.id,
    updatedAt: (preview ? row.updatedAt : (row.publishedAt ?? row.updatedAt)).toISOString(),
  })) as Record<string, unknown>[];

  const imageFields = c.fields.filter((f) => f.type === "image" || f.type === "gallery");
  const ids = new Set(items.flatMap((i) => imageFields.flatMap((f) => i[f.name] ?? [])) as string[]);
  const assets = ids.size
    ? await prisma.mediaAsset.findMany({ where: { id: { in: [...ids] } }, include: { mobileVariant: true } })
    : [];
  const byId = new Map(assets.map((a) => [a.id, toMedia(a)]));
  for (const item of items)
    for (const f of imageFields) {
      if (f.type === "gallery") item[f.name] = (item[f.name] as string[]).map((id) => byId.get(id)).filter(Boolean);
      else item[f.name.replace(/Id$/, "")] = byId.get(item[f.name] as string) ?? null;
    }
  return items.sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0));
});

const all = <T>(key: string) => load(key) as Promise<T[]>;

export const getProducts = () => all<Product>("products");
export const getCategories = () => all<Category>("categories");
export const getIndustries = () => all<Industry>("industries");
export const getTrust = () => all<Trust>("trust");
export const getBenefits = () => all<Benefit>("benefits");
export const getFaqs = () => all<Faq>("faqs");
export const getTestimonials = () => all<Testimonial>("testimonials");
export const getPosts = () => all<Post>("posts");
export const getSteps = async (group: string) => (await all<Step>("steps")).filter((s) => s.group === group);
export const getPages = () => all<Page>("pages");
export const getSections = async () => (await all<Section>("sections")).filter((s) => s.enabled);

export async function getPage(key: string) {
  return (await getPages()).find((p) => p.key === key) ?? null;
}

export async function getBanners(...placements: Banner["placement"][]) {
  const now = Date.now();
  return (await all<Banner>("banners")).filter(
    (b) =>
      b.active &&
      placements.includes(b.placement) &&
      (!b.startAt || Date.parse(b.startAt) <= now) &&
      (!b.endAt || Date.parse(b.endAt) > now),
  );
}

/** Final call-to-action and promotional banners belong to one page; no page means the homepage. */
export async function getPageBanners(pageKey: string, ...placements: Banner["placement"][]) {
  return (await getBanners(...placements)).filter((b) => (b.placement === "SEASONAL" ? "home" : b.pageKey || "home") === pageKey);
}

export async function getNavigation(location: NavItem["location"]): Promise<NavNode[]> {
  const items = (await all<NavItem>("navigation")).filter((i) => i.enabled && i.location === location);
  return items
    .filter((i) => !i.parentId)
    .map((i) => ({ ...i, children: items.filter((c) => c.parentId === i.id) }));
}

export const getSite = async () => (await all<Site>("site"))[0] as Site | undefined;
export const getFooter = async () => (await all<Footer>("footer"))[0] as Footer | undefined;
export const getSeo = async (pageKey: string) => (await all<SeoEntry>("seo")).find((s) => s.pageKey === pageKey) ?? null;
