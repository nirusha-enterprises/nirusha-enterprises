/**
 * Content for the December 2026 homepage design (docs/reference-v2.png). Safe to run more than once:
 *   - adds the About section, its photo and the Testimonials decoration images,
 *   - switches the main hero to light text on the dark photo,
 *   - fills in the Testimonials section heading,
 *   - adds the quote from the reference as an unpublished placeholder (it is not a real customer quote).
 * Changes are written to both the draft and the live version of each entry, so drafts an administrator
 * is still working on are left as they are.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Prisma } from "@prisma/client";
import { prisma } from "../../lib/db";
import { COLLECTIONS, defaultsFor } from "../../lib/content/collections";
import { dataToWrite, rowToData, table } from "../../lib/content/records";
import { contentSchema } from "../../lib/validation/content";
import { storage } from "../../lib/storage";
import { processImage } from "../../lib/storage/images";

const WHO = "Design update";

const MEDIA = [
  { key: "about", file: "about-dining.png", title: "About – restaurant table", alt: "Restaurant tables set with folded white napkins and a vase of white flowers", category: "interiors" },
  { key: "aboutLeaves", file: "about-leaves.png", title: "Gold leaves (About)", alt: "", category: "decoration" },
  { key: "greenery", file: "quote-greenery.png", title: "Blurred greenery (Testimonials)", alt: "", category: "decoration" },
  { key: "towels", file: "quote-towels.png", title: "Folded towels (Testimonials)", alt: "", category: "decoration" },
];

async function mediaId(m: (typeof MEDIA)[number]) {
  const existing = await prisma.mediaAsset.findFirst({ where: { title: m.title } });
  if (existing) return existing.id;
  const image = await processImage(await readFile(path.join(process.cwd(), "data/seed/media", m.file)));
  await storage().put(image.key, image.body, image.mimeType);
  const asset = await prisma.mediaAsset.create({
    data: { title: m.title, alt: m.alt, category: m.category, storageKey: image.key, mimeType: image.mimeType, width: image.width, height: image.height, sizeBytes: image.body.length },
  });
  return asset.id;
}

/** Sets fields on the draft and, when the entry is live, on the live version too. */
export async function patch(key: string, id: string, changes: Record<string, unknown>) {
  const c = COLLECTIONS[key];
  const row = await table(c).findUnique({ where: { id } });
  await table(c).update({ where: { id }, data: { ...changes, updatedBy: WHO } });
  if (row?.published) {
    const live = { ...(row.published as Record<string, unknown>), ...changes } as Prisma.InputJsonValue;
    await table(c).update({ where: { id }, data: { published: live, publishedAt: new Date() } });
    await prisma.contentRevision.create({ data: { collection: key, recordId: id, action: "publish", data: live, userName: WHO } });
  }
}

/** Creates an entry through the admin validation; publishes it unless `draft`. */
export async function create(key: string, data: Record<string, unknown>, extra: Record<string, unknown> = {}, draft = false) {
  const c = COLLECTIONS[key];
  const clean = contentSchema(c).parse({ ...defaultsFor(c), ...data }) as Record<string, unknown>;
  const row = await table(c).create({ data: { ...dataToWrite(c, clean, "create"), ...extra, updatedBy: WHO } });
  const snapshot = rowToData(c, row) as Prisma.InputJsonValue;
  if (!draft) await table(c).update({ where: { id: row.id }, data: { published: snapshot, publishedAt: new Date(), dirty: false } });
  await prisma.contentRevision.create({ data: { collection: key, recordId: row.id, action: draft ? "create" : "publish", data: snapshot, userName: WHO } });
  return row.id;
}

export async function applyRedesign() {
  const ids: Record<string, string> = {};
  for (const m of MEDIA) ids[m.key] = await mediaId(m);

  const hero = await prisma.banner.findFirst({ where: { placement: "HERO", archivedAt: null }, orderBy: { sortOrder: "asc" } });
  if (hero && hero.textColor !== "LIGHT") await patch("banners", hero.id, { textColor: "LIGHT", overlayOpacity: 100 });

  const sections = await prisma.pageSection.findMany({ where: { archivedAt: null }, orderBy: { sortOrder: "asc" } });
  const why = sections.find((s) => s.type === "WHY");
  if (why && why.heading === "A Trusted Partner for\nYour Business Growth") await patch("sections", why.id, { heading: "A Trusted Partner\nfor Your Business Growth" });
  const pricing = await prisma.benefit.findFirst({ where: { label: "Competitive Pricing", icon: "hand-coins" } });
  if (pricing) await patch("benefits", pricing.id, { icon: "trophy" });

  const quotes = sections.find((s) => s.type === "TESTIMONIALS");
  if (quotes && quotes.heading === "What Our Customers Say")
    await patch("sections", quotes.id, {
      eyebrow: "What Our Clients Say", heading: "Trusted by Businesses Nationwide", enabled: true, decorImageId: ids.greenery, imageId: ids.towels,
    });

  if (!sections.some((s) => s.type === "ABOUT")) {
    const after = sections.find((s) => s.type === "INDUSTRIES") ?? sections.at(-1);
    const position = (after?.sortOrder ?? 0) + 1;
    for (const s of sections.filter((x) => x.sortOrder >= position)) await patch("sections", s.id, { sortOrder: s.sortOrder + 1 });
    await create(
      "sections",
      {
        type: "ABOUT", name: "About Nirusha", eyebrow: "About Nirusha", heading: "Quality. Trust. Long-Term Value.",
        description: "At Nirusha Enterprises, we are committed to delivering premium hygiene solutions that help businesses maintain higher standards of cleanliness, comfort and care.",
        ctaLabel: "Partner With Us", ctaUrl: "/partner-with-us", imageId: ids.about, decorImageId: ids.aboutLeaves, sortOrder: position,
      },
      { pageId: sections[0]?.pageId },
    );
  }

  if (!(await prisma.testimonial.count()))
    await create(
      "testimonials",
      {
        name: "Happy Client", company: "PLACEHOLDER – replace with a real customer quote before publishing",
        quote: "Nirusha Enterprises has been our trusted partner for years. Excellent quality and timely delivery, every time.", sortOrder: 1,
      },
      {},
      true,
    );
  console.log("Homepage design content is up to date.");
}
