import "dotenv/config";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Prisma } from "@prisma/client";
import { prisma } from "../../lib/db";
import { COLLECTIONS, defaultsFor } from "../../lib/content/collections";
import { dataToWrite, rowToData, includeFor, table } from "../../lib/content/records";
import { contentSchema } from "../../lib/validation/content";
import { ROLES } from "../../lib/permissions";
import { storage } from "../../lib/storage";
import { processImage } from "../../lib/storage/images";
import * as seed from "./content";
import { applyRedesign } from "./redesign";
import { applyWebsiteContent } from "./website-content";

/** Creates a record through the same validation as the admin panel and publishes it. */
async function add(key: string, data: Record<string, unknown>, extra: Record<string, unknown> = {}) {
  const c = COLLECTIONS[key];
  const clean = contentSchema(c).parse({ ...defaultsFor(c), ...data }) as Record<string, unknown>;
  const row = await table(c).create({ data: { ...dataToWrite(c, clean, "create"), ...extra, updatedBy: "Initial setup" }, include: includeFor(c) });
  const snapshot = rowToData(c, row) as Prisma.InputJsonValue;
  await table(c).update({ where: { id: row.id }, data: { published: snapshot, publishedAt: new Date(), dirty: false } });
  await prisma.contentRevision.create({ data: { collection: key, recordId: row.id, action: "publish", data: snapshot, userName: "Initial setup" } });
  return row.id;
}

async function main() {
  for (const { key, ...role } of ROLES) await prisma.role.upsert({ where: { key }, create: { key, ...role }, update: role });

  if (await prisma.siteSettings.count()) {
    console.log("Roles are up to date. Content already exists, so nothing was changed.");
    return;
  }

  const ids: Record<string, string> = {};
  for (const m of seed.media) {
    const image = await processImage(await readFile(path.join(process.cwd(), "data/seed/media", m.file)));
    await storage().put(image.key, image.body, image.mimeType);
    const asset = await prisma.mediaAsset.create({
      data: {
        title: m.title, alt: m.alt, category: m.category, storageKey: image.key, mimeType: image.mimeType, width: image.width, height: image.height,
        sizeBytes: image.body.length, focalX: m.focalX ?? 50, focalY: m.focalY ?? 50, mobileVariantId: m.mobile ? ids[m.mobile] : null,
      },
    });
    ids[m.key] = asset.id;
  }
  console.log(`Media: ${seed.media.length}`);

  await add("site", {
    siteName: "Nirusha Enterprises", headerLogoId: ids["logo-dark"], mobileLogoId: ids["logo-gold"], headerCtaLabel: "Get a Quote", headerCtaUrl: "/contact",
    viewDetailsLabel: "View Details", enquirySuccess: "We have received your enquiry and will get back to you soon.",
  });
  await add("footer", {
    logoId: ids["logo-light"], decorImageId: ids.leaves, description: "Hygiene essentials for a cleaner,\nhealthier tomorrow.",
    quickLinksHeading: "Quick Links", supportHeading: "Support", socialHeading: "Follow Us", newsletterHeading: "Subscribe to our Newsletter",
    newsletterPlaceholder: "Your email address",
    newsletterConsent: "By subscribing you agree to receive emails from Nirusha Enterprises. You can unsubscribe at any time.",
    newsletterSuccess: "Thank you for subscribing.", copyright: "© 2024 Nirusha Enterprises. All rights reserved.",
  });

  const categoryIds: Record<string, string> = {};
  for (const [i, c] of seed.categories.entries()) categoryIds[c.slug] = await add("categories", { ...c, sortOrder: i + 1 });
  for (const [i, { text, category, ...p }] of seed.products.entries())
    await add("products", {
      ...p, categoryId: categoryIds[category], description: `<p>${text}</p><p>Contact us for sizes, pack quantities and pricing.</p>`,
      mainImageId: ids[`${p.slug}-card`], images: [ids[`${p.slug}-square`], ids[`${p.slug}-card`]], sortOrder: i + 1,
    });
  for (const [i, { image, ...x }] of seed.industries.entries())
    await add("industries", {
      ...x, imageId: ids[image], sortOrder: i + 1,
      description: "<p>Tell us which hygiene paper products you use and how often you need them, and we will prepare a quote for you.</p>",
    });
  for (const [i, [label, icon]] of seed.trust.entries()) await add("trust", { label, icon, sortOrder: i + 1 });
  for (const [i, [label, icon]] of seed.benefits.entries()) await add("benefits", { label, icon, sortOrder: i + 1 });
  for (const [i, f] of seed.faqs.entries()) await add("faqs", { ...f, sortOrder: i + 1 });

  let homeId = "";
  for (const [i, { image, ...p }] of seed.pages.entries()) {
    const id = await add("pages", { ...p, imageId: image ? ids[image] : null, sortOrder: i + 1 });
    if (p.key === "home") homeId = id;
    await add("seo", { name: p.title, pageKey: p.key, sortOrder: i + 1 });
  }
  for (const [i, s] of seed.sections.entries()) {
    const { image, decorImage, ...rest } = s as typeof s & { image?: string; decorImage?: string };
    await add("sections", { ...rest, imageId: image ? ids[image] : null, decorImageId: decorImage ? ids[decorImage] : null, sortOrder: i + 1 }, { pageId: homeId });
  }

  await add("banners", {
    name: "Main hero", placement: "HERO", eyebrow: "Premium Hygiene Solutions", title: "Elevate Comfort.\nBuild Better Spaces.", highlight: "Spaces.",
    description: "Premium toilet rolls, hand towels, napkins and more for businesses that value quality and care.",
    ctaLabel: "Request a Quote", ctaUrl: "/contact", secondaryCtaLabel: "Explore Products", secondaryCtaUrl: "/#products",
    imageId: ids.hero, mobileImageId: ids["hero-mobile"], textColor: "DARK", overlayOpacity: 100, sortOrder: 1,
  });
  await add("banners", {
    name: "Final call-to-action", placement: "FINAL_CTA", title: "Ready to Stock Up?", description: "Get premium hygiene paper supplies for your business.",
    ctaLabel: "Request a Quote", ctaUrl: "/contact", imageId: ids.tissue, imagePosition: "right", overlayOpacity: 0, sortOrder: 1,
  });

  for (const [location, items] of Object.entries(seed.navigation))
    for (const [i, item] of items.entries()) {
      const link = Array.isArray(item) ? { label: item[0], url: item[1] } : (item as { label: string; url: string; children?: unknown });
      const parentId = await add("navigation", { label: link.label, url: link.url, location, sortOrder: i + 1 });
      const children = "children" in link ? link.children : undefined;
      const entries =
        children === "products" ? seed.products.map((p) => [p.name, `/products/${p.slug}`])
          : children === "industries" ? seed.industries.map((x) => [x.name, `/industries/${x.slug}`])
          : ((children ?? []) as string[][]);
      for (const [j, [label, url]] of entries.entries()) await add("navigation", { label, url, location, parentId, sortOrder: j + 1 });
    }
  console.log("Content created and published.");
  await applyRedesign();
  await applyWebsiteContent({ force: true });
}

main().finally(() => prisma.$disconnect());
