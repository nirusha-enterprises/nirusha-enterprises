/**
 * Website texts from "Nirusha Enterprises Website Content.pdf" (December 2026), word for word.
 *   npm run content:website
 * Writes to the draft and the live version of each entry. Earlier texts stay in each entry's version history.
 * Runs once: it stops if the texts are already there, so later edits in the admin panel are not overwritten.
 * Use `npm run content:website -- --force` to write the PDF texts again.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/db";
import { COLLECTIONS } from "../../lib/content/collections";
import { table } from "../../lib/content/records";
import { create, patch } from "./redesign";

type Data = Record<string, unknown>;
const p = (...paragraphs: string[]) => paragraphs.map((t) => `<p>${t.replace(/&/g, "&amp;")}</p>`).join("");

const HOME_SECTIONS: Record<string, Data> = {
  // Not part of the PDF's homepage. Switched off, not deleted.
  TRUST: { enabled: false },
  ABOUT: { enabled: false },
  TESTIMONIALS: { enabled: false },
  PRODUCTS: { eyebrow: "", heading: "THE EVERYDAY LINE-UP", highlight: "", description: "", ctaLabel: "View All Products", ctaUrl: "/products" },
  WHY: {
    eyebrow: "THE THINGS THAT MATTER MOST", heading: "We believe good supply should never be a guessing game.", highlight: "",
    description: "Running a business comes with enough surprises. Your everyday essentials shouldn’t be one of them.\n\nThat’s why we focus on the things that matter beyond the product itself.",
    ctaLabel: "", ctaUrl: "",
  },
  INDUSTRIES: {
    eyebrow: "INDUSTRIES WE SERVE", heading: "Different businesses. Different needs. One dependable partner.", highlight: "",
    description: "A hotel, a hospital and a corporate office may have very different routines. But they all have one thing in common: everyday essentials that need to be available, reliable and ready to use.\nWe work with businesses across industries to make purchasing simpler.",
    ctaLabel: "Explore Industries We Serve", ctaUrl: "/industries",
  },
};
const PROCESS = {
  type: "PROCESS", name: "How we work", eyebrow: "GOOD BUSINESS STARTS WITH A SIMPLE PROCESS.",
  heading: "From your requirement to our delivery.\nFour steps. No complications.",
};

const PRODUCTS: Record<string, Data> = {
  "toilet-rolls": {
    shortDescription: "Comfort that keeps every washroom ready", summary: "Soft, dependable rolls designed for everyday use.", ctaLabel: "Explore Toilet Rolls",
    headline: "COMFORT THAT NEVER GOES OUT OF USE",
    description: p("Our toilet rolls are designed for everyday comfort and functionality, with options for standard washrooms and high-traffic facilities."),
    features: ["Soft feel for everyday comfort.", "Strength suited to regular use.", "Consistent sheet counts.", "Hygienically sealed packaging.", "Standard and jumbo roll options."],
  },
  "hand-towels": {
    shortDescription: "A cleaner way to dry", summary: "Absorbent, quick-drying paper towels designed for busy washrooms and everyday hand-drying needs.", ctaLabel: "Explore Hand Towels",
    headline: "A BETTER WAY TO DRY",
    description: p("Our paper hand towels offer an absorbent, convenient solution for offices, hotels, healthcare facilities and other commercial spaces."),
    features: ["High absorbency.", "Quick-drying convenience.", "Options for common dispenser types.", "Easy storage and replenishment."],
  },
  napkins: {
    shortDescription: "Every table deserves a thoughtful touch", summary: "From everyday dining to special occasions, our napkins bring convenience", ctaLabel: "Explore Napkins",
    headline: "THE LITTLE DETAIL THAT COMPLETES THE TABLE",
    description: p("Our napkins are designed for restaurants, cafés, hotels, caterers and food-service businesses."),
    features: ["Soft and absorbent.", "Neat, uniform folds.", "Multiple sizes for different services.", "Printed and customised options.", "Suitable for everyday and special occasions."],
  },
  "facial-tissues": {
    shortDescription: "A little comfort goes a long way", summary: "Soft, gentle tissues for hotel rooms, office desks, reception areas and everyday guest experiences.", ctaLabel: "Explore Facial Tissues",
    headline: "A LITTLE COMFORT, WHEREVER IT’S NEEDED",
    description: p("Our facial tissues bring everyday convenience to hotel rooms, office desks, reception areas, clinics and customer spaces."),
    features: ["Gentle feel.", "Convenient single-sheet dispensing.", "Neat packaging options.", "Suitable for guest and customer-facing spaces."],
  },
  "kitchen-towels": {
    shortDescription: "Ready for every spill, splash and clean-up.", summary: "Strong, absorbent kitchen towels that make everyday cleaning and kitchen tasks easier.", ctaLabel: "Explore Kitchen Towels",
    headline: "READY FOR THE MESSY SIDE OF EVERYDAY",
    description: p("Our kitchen towel rolls are designed for homes, commercial kitchens, food-service counters, pantries and everyday cleaning tasks."),
    features: ["Absorbs water and oil.", "Strength suited to everyday cleaning.", "Convenient perforated sheets.", "Easy storage and handling."],
  },
};

const INDUSTRIES: Record<string, Data> = {
  "hotels-hospitality": {
    shortDescription: "For guest rooms, washrooms, housekeeping and dining spaces.", headline: "A BETTER GUEST EXPERIENCE BEGINS WITH THE DETAILS.",
    description: p("Guests may not remember every little thing about their stay, but they notice when something isn’t right.", "From soft tissues in guest rooms to napkins at the dining table, we help hotels, resorts and homestays keep their everyday essentials ready."),
    ctaLabel: "Enquire for Hospitality Supply", ctaUrl: "/contact?interest=bulk",
  },
  "offices-corporates": {
    shortDescription: "For workplaces that need well-stocked washrooms and pantries.", headline: "A WORKPLACE THAT RUNS WELL TAKES CARE OF THE LITTLE THINGS",
    description: p("From washrooms to pantries, workplace essentials play a part in everyday employee and visitor experiences.", "We supply offices, co-working spaces and corporate campuses with products that support their daily requirements."),
    ctaLabel: "Enquire for Corporate Supply", ctaUrl: "/contact?interest=bulk",
  },
  "restaurants-cafes-caterers": {
    shortDescription: "For everything from table napkins to kitchen clean-ups.", headline: "FROM THE KITCHEN TO THE TABLE, WE’VE GOT THE ESSENTIALS COVERED.",
    description: p("A busy food-service business goes through paper essentials every day. The right products help keep service smooth and workspaces ready.", "We support restaurants, cafés, cloud kitchens, sweet shops and catering businesses."),
    ctaLabel: "Enquire for Food-Service Supply", ctaUrl: "/contact?interest=bulk",
  },
  "hospitals-clinics": {
    shortDescription: "For everyday hygiene essentials in patient and clinical areas.", headline: "WHEN HYGIENE MATTERS MOST, THE BASICS MATTER TOO.",
    description: p("Healthcare spaces need convenient, single-use hygiene products across multiple areas.", "We supply hospitals, clinics, diagnostic centres and pharmacies with everyday paper essentials."),
    ctaLabel: "Enquire for Healthcare Supply", ctaUrl: "/contact?interest=bulk",
  },
  "retailers-distributors": {
    shortDescription: "For dependable product supply and long-term business opportunities.", headline: "BETTER PRODUCTS WITH STRONGER PARTNERSHIPS",
    description: p("Every retail and distribution business needs products it can confidently offer its customers.", "We work with wholesalers, distributors, general stores and supermarkets looking for a dependable hygiene paper supply partner."),
    ctaLabel: "Become a Distributor", ctaUrl: "/become-a-distributor",
  },
  "schools-colleges-institutions": {
    shortDescription: "For high-usage facilities that need consistent, planned supply.", headline: "MORE PEOPLE. MORE USAGE. MORE REASON TO PLAN AHEAD.",
    description: p("Educational institutions, hostels, gyms and large facilities need hygiene essentials across multiple washrooms and common areas.", "We help institutions manage their recurring requirements with planned supply and bulk-order options."),
    ctaLabel: "Enquire for Institutional Supply", ctaUrl: "/contact?interest=bulk",
  },
};

/** `was`: the label this one replaces. */
const BENEFITS = [
  { was: "Consistent Quality", label: "CONSISTENCY THAT COUNTS", icon: "shield-check", description: "The quality you approve is the quality you should receive. We focus on consistent softness, ply, sheet count and product specifications across orders." },
  { was: "Reliable Supply", label: "SUPPLY YOU CAN COUNT ON", icon: "truck", description: "From one-time requirements to planned monthly orders, we work around your consumption and delivery needs." },
  { was: "Competitive Pricing", label: "PRICING WITHOUT SURPRISES", icon: "hand-coins", description: "Clear quotations, transparent pricing and proper GST invoicing. Because business relationships work best when everything is upfront." },
  { was: "Long-Term Partnership", label: "ONE PARTNER. EVERYDAY ESSENTIALS.", icon: "package", description: "Simplify your purchasing with a growing range of hygiene and household essentials under one roof." },
];

const STEPS: Record<string, [string, string][]> = {
  bulk: [
    ["SHARE YOUR REQUIREMENT", "Tell us which products you need, the quantities, specifications and purchase frequency."],
    ["GET PRICING & SAMPLES", "Receive a clear quotation and request samples to evaluate the products."],
    ["CONFIRM YOUR ORDER", "Finalise quantities, specifications, delivery schedules and payment terms."],
    ["RECEIVE YOUR SUPPLY", "We deliver as per the agreed schedule, with GST invoicing and support for future requirements."],
  ],
  distributor: [
    ["FAIR TRADE MARGINS", "Transparent distributor pricing designed to support sustainable business opportunities."],
    ["RELIABLE SUPPLY", "Planned procurement and supply discussions to help you serve your customers with confidence."],
    ["A GROWING PRODUCT PORTFOLIO", "Start with hygiene paper essentials and explore additional household essentials as our portfolio expands."],
  ],
  home: [
    ["TELL US WHAT YOU NEED", "Share your product requirements, quantities, specifications and frequency of purchase."],
    ["EXPLORE BEFORE YOU COMMIT", "Receive a clear quotation with a promised amount."],
    ["LET’S GET THE DETAILS RIGHT", "Finalise quantities, product specifications, pricing, payment terms and delivery schedules."],
    ["WE TAKE IT FROM THERE", "Receive your order as per the agreed schedule, with proper GST invoicing and support for future requirements."],
  ],
};

const none = { eyebrow: "", highlight: "", intro: "", body: "", ctaLabel: "", ctaUrl: "", secondaryCtaLabel: "", secondaryCtaUrl: "" };
const PAGES: (Data & { key: string; title: string })[] = [
  {
    key: "about", title: "About", eyebrow: "OUR STORY, OUR PURPOSE", heading: "BEHIND THE EVERYDAY, THERE’S A BETTER WAY TO DO BUSINESS.",
    intro: "Nirusha Enterprises was built on a simple idea: everyday hygiene essentials deserve the same attention to quality and reliability as everything else in a business. We bring together essential products, dependable supply and a long-term approach to business partnerships.",
  },
  {
    key: "our-story", title: "Our Story", heading: "IT STARTED WITH THE THINGS PEOPLE RARELY THINK ABOUT.",
    body: p(
      "A tissue in a hotel room. A hand towel in an office washroom. A napkin on a restaurant table. These products may seem small, but they are part of thousands of everyday experiences. For businesses, managing these essentials isn’t always simple. Inconsistent product quality, uncertain deliveries and changing prices can turn routine purchasing into an unnecessary challenge.",
      "We saw an opportunity to make things simpler. Nirusha Enterprises was founded to bring businesses a more dependable way to source hygiene essentials. We began with five core product categories: toilet rolls, hand towels, napkins, facial tissues and kitchen towels. Our approach is built around three things: consistent quality, reliable supply and honest business relationships.",
    ) + "<blockquote>Because being a good supplier is not just about delivering products. It’s about delivering on promises.</blockquote>",
  },
  {
    key: "mission-vision", title: "Mission & Vision", eyebrow: "WHAT DRIVES US", heading: "Mission & Vision",
    body: "<h2>OUR MISSION</h2>" + p("Make everyday essentials effortless to source, dependable to use and easier to manage for every business we serve. We aim to do this through consistent products, dependable supply and honest business practices.")
      + "<h2>OUR VISION</h2>" + p("Build a family of trusted household essentials brands that make everyday living and working better across India and the world."),
  },
  {
    // Listed in the PDF's page list, but without a text of its own: this is the PDF's quality statement from "Why Nirusha?".
    key: "quality-promise", title: "Quality Promise", eyebrow: "Quality Promise", heading: "CONSISTENCY THAT COUNTS",
    body: p("The quality you approve is the quality you should receive. We focus on consistent softness, ply, sheet count and product specifications across orders."),
  },
  {
    key: "our-journey", title: "Our Journey", eyebrow: "Our Journey", heading: "We’re building our future one partnership at a time.",
    body: p(
      "Nirusha Enterprises is at the beginning of its journey, with a clear focus on building dependable supply relationships and expanding its product portfolio thoughtfully.",
      "We believe growth is not just about adding more products. It’s about building stronger partnerships, improving the way we serve and creating value that lasts.",
    ) + "<blockquote>And we’d love to have you be part of that journey.</blockquote>",
    ctaLabel: "Become a Distributor", ctaUrl: "/become-a-distributor", secondaryCtaLabel: "Contact Us", secondaryCtaUrl: "/contact",
  },
  {
    key: "products", title: "Products", eyebrow: "OUR PRODUCTS", heading: "THE ESSENTIALS COLLECTION",
    intro: "From washrooms and workspaces to dining tables and commercial kitchens, discover the hygiene paper essentials businesses rely on every day.",
  },
  {
    key: "industries", title: "Industries", eyebrow: "INDUSTRIES WE SERVE", heading: "BUILT AROUND BUSINESS NEEDS",
    intro: "A hotel prepares for guests. A restaurant prepares for service. An office prepares for another productive day.\n\nDifferent routines, different requirements, but one common need: dependable hygiene essentials.\n\nNirusha Enterprises supports businesses across industries with everyday solutions.",
  },
  {
    key: "partner-with-us", title: "Partner With Us", eyebrow: "PARTNER WITH US", heading: "LET’S MAKE GOOD BUSINESS A REGULAR THING.",
    intro: "Whether you need a one-time bulk order, a regular supply arrangement or a long-term distribution partnership, Nirusha Enterprises is ready to work with you.\n\nLet’s find the right way to work together.",
  },
  {
    key: "bulk-business-orders", title: "Bulk & Business Orders", eyebrow: "Bulk & Business Orders", heading: "BUSINESS NEEDS DON’T STOP. NEITHER SHOULD YOUR SUPPLY.",
    intro: "From a single bulk purchase to recurring procurement, we make it easier to manage your everyday hygiene paper requirements.",
    ctaLabel: "Discuss a Bulk Order", ctaUrl: "/contact?interest=bulk",
  },
  {
    key: "become-a-distributor", title: "Become a Distributor", eyebrow: "Become a Distributor", heading: "PARTNERSHIPS THAT GO BEYOND THE FIRST ORDER.",
    intro: "We’re looking to connect with distributors, wholesalers and resellers who want to build a dependable hygiene paper business.\n\nIf you believe in long-term relationships, consistent products and opportunities to grow, we’d like to hear from you.",
    ctaLabel: "Become a Distributor", ctaUrl: "/contact?interest=distributor",
  },
  {
    key: "request-a-catalogue", title: "Request a Catalogue", eyebrow: "Request a Catalogue", heading: "Get the Nirusha product catalogue.",
    intro: "Explore our range of hygiene paper essentials in one convenient document. Whether you’re a procurement manager, business owner, retailer or distributor, our catalogue will help you understand the available product formats and pack options.",
    ctaLabel: "Request a Catalogue", ctaUrl: "/contact?interest=catalogue",
  },
  { key: "blogs", title: "Blogs", heading: "Blogs" },
  {
    key: "faq", title: "FAQ", eyebrow: "FREQUENTLY ASKED QUESTIONS", heading: "Everything you need to know before we get started.",
    intro: "A little clarity makes every business relationship easier. Here are answers to some of the questions we hear most often.",
  },
  {
    key: "contact", title: "Contact", eyebrow: "GET IN TOUCH", heading: "GOOD THINGS START WITH A CONVERSATION.",
    intro: "Let’s talk about your business requirements.\n\nWhether you’re looking for a bulk order, regular supply, product samples or a distribution opportunity, we’d love to hear from you.\n\nReach out to our team or leave us a message. Let’s explore how we can work together.",
  },
  {
    // Listed in the PDF's page list, but without a text of its own: the intro is the PDF's text from the Products page.
    key: "get-a-quote", title: "Get a Quote", heading: "Get a Quote",
    intro: "Tell us your product requirements, quantities and preferred delivery frequency. We’ll help you with a quotation and samples.",
  },
];

const FAQS: [string, string][] = [
  ["Who does Nirusha Enterprises supply to?", "We supply businesses across multiple industries, including hotels, offices, restaurants, cafés, caterers, hospitals, clinics, schools, educational institutions, retailers and distributors."],
  ["What products do you offer?", "Our current product range includes toilet rolls, hand towels, napkins, facial tissues and kitchen towels, available in different formats and pack sizes. We also plan to expand into additional household and cleaning essentials."],
  ["Is there a minimum order quantity?", "Minimum order quantities vary depending on the product and format. Share your requirements with us, and our team will confirm the applicable quantities."],
  ["Can I request samples before placing an order?", "Absolutely. We encourage businesses to evaluate product samples before their first bulk order. Mention your sample requirement when requesting a quotation."],
  ["Do you provide GST invoices?", "Yes. Nirusha Enterprises is GST registered, and every order comes with a proper GST invoice."],
  ["Where do you deliver?", "Share your city and delivery location with us when requesting a quotation. Our team will confirm the available delivery options and timelines."],
  ["How long does delivery take?", "Delivery timelines depend on the product, order quantity and delivery location. We’ll share the applicable timeline with your quotation."],
  ["Can I arrange a regular monthly supply?", "Yes. We can discuss a regular supply arrangement based on your consumption and delivery requirements."],
  ["Can you print our logo on napkins?", "Yes, customised logo printing on napkins is available on request. Share your logo, preferred size and quantity so we can discuss the available options."],
  ["What are your payment terms?", "Payment terms are mutually discussed and agreed upon when the order is confirmed."],
  ["How can I become a Nirusha distributor?", "We’re happy to connect with interested distributors, wholesalers and resellers. Contact us through our <a href=\"/become-a-distributor\">Become a Distributor</a> section to start a conversation."],
  ["Does Nirusha sell directly to households?", "Nirusha Enterprises currently focuses on B2B supply. Our vision also includes building consumer-focused household essentials brands in the future."],
];
/** The three starting questions, now answered by the ones above. */
const OLD_FAQS = ["Which products do you offer?", "How do I request a quote?", "Which kinds of businesses do you supply?"];

const HERO = {
  eyebrow: "", title: "THE ESSENTIALS\nBEHIND EVERY\nGREAT EXPERIENCE", highlight: "GREAT EXPERIENCE", subtitle: "", description: "",
  ctaLabel: "Let’s Begin", ctaUrl: "/#products", secondaryCtaLabel: "", secondaryCtaUrl: "",
};
const HOME_CTA = {
  title: "Your business runs on a hundred little things. Let’s make one less thing to worry about.", highlight: "", subtitle: "",
  description: "Tell us what you need. We’ll help you find the right products and a supply plan that works.",
  ctaLabel: "GET A QUOTE", ctaUrl: "/get-a-quote", secondaryCtaLabel: "TALK TO OUR TEAM", secondaryCtaUrl: "/contact",
};
const PAGE_BANNERS: (Data & { name: string; image: string })[] = [
  {
    name: "Products: custom requirements", placement: "PROMOTIONAL", pageKey: "products", image: "About – restaurant table", overlayOpacity: 100,
    title: "YOUR BUSINESS HAS ITS OWN WAY OF DOING THINGS. WE GET THAT.", subtitle: "Need something beyond the standard?",
    description: "Looking for a specific size, ply, GSM, pack configuration or logo-printed napkins?\n\nShare your requirements with us. We’ll review the specifications and discuss the available options.",
    ctaLabel: "Discuss Custom Requirements", ctaUrl: "/contact?interest=bulk",
  },
  {
    name: "Products: final call-to-action", placement: "FINAL_CTA", pageKey: "products", image: "Flowing tissue paper", imagePosition: "right", overlayOpacity: 0,
    title: "Found what you need? Let’s get your business stocked.",
    description: "Tell us your product requirements, quantities and preferred delivery frequency. We’ll help you with a quotation and samples.",
    ctaLabel: "Request a Quote", ctaUrl: "/get-a-quote", secondaryCtaLabel: "Get the Catalogue", secondaryCtaUrl: "/request-a-catalogue",
  },
  {
    name: "Industries: final call-to-action", placement: "FINAL_CTA", pageKey: "industries", image: "Flowing tissue paper", imagePosition: "right", overlayOpacity: 0,
    title: "Whatever your business does, the essentials should always be sorted.",
    description: "Let’s understand your requirements and build a supply arrangement around your business.",
    ctaLabel: "Talk to Our Team", ctaUrl: "/contact",
  },
  {
    name: "FAQ: final call-to-action", placement: "FINAL_CTA", pageKey: "faq", image: "Flowing tissue paper", imagePosition: "right", overlayOpacity: 0,
    title: "Didn’t find what you were looking for?",
    description: "We’re just a conversation away. Tell us what you’d like to know, and our team will be happy to help.",
    ctaLabel: "CONTACT US", ctaUrl: "/contact", secondaryCtaLabel: "REQUEST A QUOTE", secondaryCtaUrl: "/get-a-quote",
  },
];

const POSTS = [
  {
    slug: "the-essentials-you-dont-notice-until-theyre-missing", title: "The Essentials You Don’t Notice Until They’re Missing", file: "the-essentials-you-dont-notice.html", image: "About – restaurant table",
    excerpt: "The best daily necessities often work silently and don't interfere with anyone's experience. They operate as expected, are accessible when needed, and provide a little ease to daily encounters.",
  },
  {
    slug: "how-to-choose-the-right-paper-hand-towels", title: "How to Choose the Right Paper Hand Towels for Your Business", file: "choose-paper-hand-towels.html", image: "Hand towels – card",
    excerpt: "Selecting paper hand towels for businesses involves more than just purchasing a product. Finding the ideal balance between quality, format, usage, and supply is crucial.",
  },
];

type Link = [label: string, url: string];
const HEADER: { label: string; url: string; children?: Link[] }[] = [
  { label: "Home", url: "/" },
  { label: "About", url: "/about", children: [["Our Story", "/our-story"], ["Mission & Vision", "/mission-vision"], ["Quality Promise", "/quality-promise"], ["Our Journey", "/our-journey"]] },
  { label: "Products", url: "/products", children: [["All Products", "/products"], ["Toilet Rolls", "/products/toilet-rolls"], ["Hand Towels", "/products/hand-towels"], ["Napkins", "/products/napkins"], ["Facial Tissues", "/products/facial-tissues"], ["Kitchen Towels", "/products/kitchen-towels"]] },
  {
    label: "Industries", url: "/industries",
    children: [["All Industries", "/industries"], ["Hotels & Hospitality", "/industries/hotels-hospitality"], ["Offices & Corporates", "/industries/offices-corporates"], ["Restaurants, Cafés & Caterers", "/industries/restaurants-cafes-caterers"], ["Hospitals & Clinics", "/industries/hospitals-clinics"], ["Retailers & Distributors", "/industries/retailers-distributors"], ["Schools, Colleges & Institutions", "/industries/schools-colleges-institutions"]],
  },
  { label: "Partner With Us", url: "/partner-with-us", children: [["Bulk & Business Orders", "/bulk-business-orders"], ["Become a Distributor", "/become-a-distributor"], ["Request a Catalogue", "/request-a-catalogue"]] },
  { label: "Blogs", url: "/blogs" },
  { label: "FAQ", url: "/faq" },
  { label: "Contact", url: "/contact" },
];

/** Updates the matching entry, or creates and publishes it. */
async function put(key: string, where: object, data: Data, extra: Data = {}) {
  const [row] = await table(COLLECTIONS[key]).findMany({ where: { ...where, ...("archivedAt" in where ? {} : { archivedAt: null }) }, take: 1 });
  if (!row) return create(key, data, extra);
  await patch(key, row.id, data);
  return row.id;
}

async function mediaId(title: string) {
  return (await prisma.mediaAsset.findFirst({ where: { title } }))?.id ?? null;
}

async function navigation() {
  const c = COLLECTIONS.navigation;
  const existing = await table(c).findMany({ where: { location: "HEADER", archivedAt: null } });
  for (const [i, item] of HEADER.entries()) {
    const link = { label: item.label, url: item.url, sortOrder: i + 1, enabled: true };
    const top = existing.find((r) => !r.parentId && r.url === item.url);
    if (top) await patch("navigation", top.id, link);
    const parentId = top?.id ?? (await create("navigation", { ...link, location: "HEADER" }));
    const old = existing.filter((r) => r.parentId === parentId);
    const children = item.children ?? [];
    for (const [j, [label, url]] of children.entries()) {
      const row = old.find((r) => r.url === url);
      const child = { label, url, sortOrder: j + 1, enabled: true };
      if (row) await patch("navigation", row.id, child);
      else await create("navigation", { ...child, location: "HEADER", parentId });
    }
    // Entries that are not in the PDF's menu are switched off, not deleted.
    for (const r of old.filter((x) => !children.some(([, url]) => url === x.url))) await patch("navigation", r.id, { enabled: false, sortOrder: 100 });
  }
}

export async function applyWebsiteContent({ force = false } = {}) {
  // The homepage steps are written last, so they also tell whether an earlier run was completed.
  if (!force && (await prisma.step.count({ where: { group: "home" } }))) {
    console.log("The website texts are already there, so nothing was changed.");
    return;
  }

  for (const [slug, data] of Object.entries(PRODUCTS)) {
    const row = await prisma.product.findUnique({ where: { slug } });
    if (row) await patch("products", row.id, data);
    else console.warn(`Skipped: there is no product with the address “${slug}”.`);
  }
  for (const [slug, data] of Object.entries(INDUSTRIES)) {
    const row = await prisma.industry.findUnique({ where: { slug } });
    if (row) await patch("industries", row.id, data);
    else console.warn(`Skipped: there is no industry with the address “${slug}”.`);
  }
  for (const [i, { was, ...data }] of BENEFITS.entries()) await put("benefits", { label: { in: [was, data.label] } }, { ...data, sortOrder: i + 1 });

  for (const [i, page] of PAGES.entries()) {
    await put("pages", { key: page.key }, { ...none, ...page, sortOrder: i + 2 });
    if (!(await prisma.sEOSettings.count({ where: { pageKey: page.key } }))) await create("seo", { name: page.title, pageKey: page.key, sortOrder: i + 2 });
  }
  for (const [i, [question, answer]] of FAQS.entries()) await put("faqs", { question }, { question, answer: `<p>${answer}</p>`, sortOrder: i + 1 });
  await prisma.fAQ.updateMany({ where: { question: { in: OLD_FAQS } }, data: { archivedAt: new Date(), published: Prisma.DbNull, publishedAt: null, dirty: true } });

  for (const { file, image, ...post } of POSTS) {
    const body = await readFile(path.join(process.cwd(), "data/seed/blogs", file), "utf8");
    await put("posts", { slug: post.slug }, { ...post, body, imageId: await mediaId(image), sortOrder: POSTS.findIndex((x) => x.slug === post.slug) + 1 });
  }

  const hero = await prisma.banner.findFirst({ where: { placement: "HERO", archivedAt: null }, orderBy: { sortOrder: "asc" } });
  if (hero) await patch("banners", hero.id, HERO);
  const cta = await prisma.banner.findFirst({ where: { placement: "FINAL_CTA", pageKey: "", archivedAt: null }, orderBy: { sortOrder: "asc" } });
  if (cta) await patch("banners", cta.id, HOME_CTA);
  for (const { image, ...banner } of PAGE_BANNERS) await put("banners", { name: banner.name }, { ...banner, imageId: await mediaId(image) });

  const sections = await prisma.pageSection.findMany({ where: { archivedAt: null }, orderBy: { sortOrder: "asc" } });
  for (const s of sections) if (HOME_SECTIONS[s.type]) await patch("sections", s.id, HOME_SECTIONS[s.type]);
  if (!sections.some((s) => s.type === "PROCESS")) {
    const position = (sections.find((s) => s.type === "INDUSTRIES")?.sortOrder ?? 0) + 1;
    for (const s of sections.filter((x) => x.sortOrder >= position)) await patch("sections", s.id, { sortOrder: s.sortOrder + 1 });
    await create("sections", { ...PROCESS, sortOrder: position }, { pageId: sections[0]?.pageId });
  }

  await navigation();
  await patch("site", "site", { headerCtaLabel: "Get a Quote", headerCtaUrl: "/get-a-quote" });

  for (const [group, steps] of Object.entries(STEPS))
    for (const [i, [title, text]] of steps.entries()) await put("steps", { group, title }, { group, title, text, sortOrder: i + 1 });
  console.log("Website texts published.");
}
