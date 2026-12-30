import type { Permission } from "@/lib/permissions";

/** Field and collection definitions. Client-safe: drives the admin forms, validation and the publishing engine. */

export type FieldType =
  | "text" | "textarea" | "richtext" | "slug" | "number" | "boolean" | "select" | "image" | "gallery"
  | "icon" | "url" | "email" | "datetime" | "list" | "specs" | "relation";

export type Field = {
  name: string;
  type: FieldType;
  label: string;
  help?: string;
  required?: boolean;
  max?: number;
  min?: number;
  options?: { value: string; label: string }[];
  relation?: string;
  default?: unknown;
  /** Show the field only when another field has one of these values. */
  when?: { field: string; in: string[] };
  group?: string;
  /** Cannot be changed after creation. */
  locked?: boolean;
};

export type Collection = {
  key: string;
  /** Prisma client delegate name */
  model: string;
  label: string;
  singular: string;
  description: string;
  permission: Permission;
  titleField: string;
  subtitleField?: string;
  imageField?: string;
  singleton?: string;
  /** Rows come with the design: they can be edited and hidden, not added or deleted. */
  fixed?: boolean;
  /** Rows whose slug is listed here cannot be archived or deleted. */
  systemKeys?: string[];
  slugField?: string;
  filterField?: string;
  previewPath: (data: Record<string, unknown>) => string;
  fields: Field[];
};

const seoFields: Field[] = [
  { name: "seoTitle", type: "text", label: "SEO title", max: 70, group: "SEO", help: "Leave empty to use the name." },
  { name: "seoDescription", type: "textarea", label: "Meta description", max: 170, group: "SEO" },
  { name: "ogImageId", type: "image", label: "Social sharing image", group: "SEO", help: "Best at 1200 × 630 px." },
  { name: "canonicalUrl", type: "url", label: "Canonical URL", group: "SEO", help: "Only needed when the same content lives at another address." },
  { name: "noIndex", type: "boolean", label: "Hide from search engines (noindex)", group: "SEO" },
];

const highlightHelp = "The part of the heading to show in gold. Must match the heading text exactly.";
const order: Field = { name: "sortOrder", type: "number", label: "Display order", min: 0, default: 0, help: "Leave at 0 to add a new entry at the end." };

export const PAGE_OPTIONS = [
  { value: "", label: "—" },
  { value: "about", label: "About" },
  { value: "products", label: "Products" },
  { value: "industries", label: "Industries" },
  { value: "partner-with-us", label: "Partner With Us" },
  { value: "blogs", label: "Blogs" },
  { value: "faq", label: "FAQ" },
  { value: "contact", label: "Contact" },
  { value: "get-a-quote", label: "Get a Quote" },
];

export const SYSTEM_PAGES = [
  "home", "about", "products", "industries", "partner-with-us", "blogs", "faq", "contact", "get-a-quote",
  "our-story", "mission-vision", "quality-promise", "our-journey",
  "bulk-business-orders", "become-a-distributor", "request-a-catalogue",
  "shipping-info", "returns", "privacy-policy", "terms-of-use",
];

/** Pages that belong to a main page: linked from it, and shown below it in the breadcrumb. */
export const SUBPAGES: Record<string, string[]> = {
  about: ["our-story", "mission-vision", "quality-promise", "our-journey"],
  "partner-with-us": ["bulk-business-orders", "become-a-distributor", "request-a-catalogue"],
};

/** Where a group of steps appears. Groups with a page are shown on that page, below its text. */
export const STEP_GROUPS: { value: string; label: string; page?: string; heading?: string; numbered: boolean }[] = [
  { value: "home", label: "Homepage: how we work", numbered: true },
  { value: "bulk", label: "Bulk & Business Orders: how it works", page: "bulk-business-orders", heading: "HOW IT WORKS", numbered: true },
  { value: "distributor", label: "Become a Distributor: benefits", page: "become-a-distributor", heading: "WHY PARTNER WITH NIRUSHA?", numbered: false },
];

export const COLLECTIONS: Record<string, Collection> = {
  products: {
    key: "products", model: "product", label: "Products", singular: "product",
    description: "Everything shown in the product listing, the homepage carousel and the product pages.",
    permission: "content.edit", titleField: "name", subtitleField: "shortDescription", imageField: "mainImageId",
    slugField: "slug", filterField: "categoryId",
    previewPath: (d) => `/products/${d.slug}`,
    fields: [
      { name: "name", type: "text", label: "Product name", required: true, max: 120 },
      { name: "slug", type: "slug", label: "URL slug", required: true, help: "Appears in the address: /products/your-slug" },
      { name: "categoryId", type: "relation", relation: "categories", label: "Category" },
      { name: "shortDescription", type: "text", label: "Short description", max: 160, help: "The line under the name on product cards." },
      { name: "summary", type: "textarea", label: "Card text", max: 300, help: "Shown on product cards below the short description." },
      { name: "ctaLabel", type: "text", label: "Card link label", max: 40, help: "Leave empty to use the shared label from Website Settings." },
      { name: "headline", type: "text", label: "Page headline", max: 160, help: "Shown under the name on the product page and the Products page. Uses the short description when empty." },
      { name: "description", type: "richtext", label: "Full description" },
      { name: "mainImageId", type: "image", label: "Main image", help: "Used on cards. A wide image (about 12:5) fits best." },
      { name: "images", type: "gallery", label: "Gallery images", help: "Shown on the product page, in this order." },
      { name: "features", type: "list", label: "Features", help: "One feature per row." },
      { name: "specifications", type: "specs", label: "Specifications", help: "Only publish figures you have confirmed." },
      { name: "featured", type: "boolean", label: "Customer favourite", help: "Listed under “Customer Favorites”." },
      order,
      ...seoFields,
    ],
  },
  categories: {
    key: "categories", model: "productCategory", label: "Product Categories", singular: "category",
    description: "Groups used to filter the product listing.",
    permission: "content.edit", titleField: "name", subtitleField: "slug", imageField: "imageId", slugField: "slug",
    previewPath: (d) => `/products/category/${d.slug}`,
    fields: [
      { name: "name", type: "text", label: "Category name", required: true, max: 120 },
      { name: "slug", type: "slug", label: "URL slug", required: true },
      { name: "description", type: "textarea", label: "Description", max: 600 },
      { name: "imageId", type: "image", label: "Header image" },
      order,
      ...seoFields,
    ],
  },
  industries: {
    key: "industries", model: "industry", label: "Industries", singular: "industry",
    description: "The sector cards on the homepage and the industry pages.",
    permission: "content.edit", titleField: "name", subtitleField: "slug", imageField: "imageId", slugField: "slug",
    previewPath: (d) => (d.detailPage ? `/industries/${d.slug}` : "/industries"),
    fields: [
      { name: "name", type: "text", label: "Name", required: true, max: 120 },
      { name: "slug", type: "slug", label: "URL slug", required: true },
      { name: "icon", type: "icon", label: "Icon", default: "building-2" },
      { name: "imageId", type: "image", label: "Image", help: "A dark overlay is added automatically so the label stays readable." },
      { name: "shortDescription", type: "textarea", label: "Short description", max: 300 },
      { name: "headline", type: "text", label: "Page headline", max: 160, help: "The large heading on this industry’s page. Uses the name when empty." },
      { name: "description", type: "richtext", label: "Page content" },
      { name: "ctaLabel", type: "text", label: "Button label", max: 40, help: "“Request a Quote” when empty." },
      { name: "ctaUrl", type: "url", label: "Button link" },
      { name: "detailPage", type: "boolean", label: "Give this industry its own page", default: true },
      order,
      ...seoFields,
    ],
  },
  banners: {
    key: "banners", model: "banner", label: "Hero & Banners", singular: "banner",
    description: "Hero slides, the final call-to-action, promotional and seasonal banners, and inner-page headers.",
    permission: "content.edit", titleField: "name", subtitleField: "placement", imageField: "imageId", filterField: "placement",
    previewPath: (d) => (d.placement === "SECTION" && d.pageKey ? `/${d.pageKey}` : "/"),
    fields: [
      { name: "name", type: "text", label: "Internal name", required: true, max: 120, help: "Only visible in the admin panel." },
      {
        name: "placement", type: "select", label: "Where it appears", required: true, default: "PROMOTIONAL",
        options: [
          { value: "HERO", label: "Homepage hero (several = slides)" },
          { value: "FINAL_CTA", label: "Final call-to-action" },
          { value: "PROMOTIONAL", label: "Promotional banner" },
          { value: "SEASONAL", label: "Homepage seasonal banner" },
          { value: "SECTION", label: "Header of an inner page" },
        ],
      },
      { name: "pageKey", type: "select", label: "Page", options: PAGE_OPTIONS, when: { field: "placement", in: ["SECTION", "FINAL_CTA", "PROMOTIONAL"] }, help: "Final call-to-action: Home, Products, Industries and FAQ. Promotional banner: Home and Products. — means the homepage." },
      { name: "eyebrow", type: "text", label: "Eyebrow text", max: 80, help: "The small label above the title." },
      { name: "title", type: "textarea", label: "Title", max: 160, help: "Press Enter for a line break." },
      { name: "highlight", type: "text", label: "Gold highlight", max: 80, help: highlightHelp },
      { name: "subtitle", type: "text", label: "Subtitle", max: 160 },
      { name: "description", type: "textarea", label: "Description", max: 400 },
      { name: "ctaLabel", type: "text", label: "Button label", max: 40, group: "Buttons" },
      { name: "ctaUrl", type: "url", label: "Button link", group: "Buttons" },
      { name: "secondaryCtaLabel", type: "text", label: "Second button label", max: 40, group: "Buttons" },
      { name: "secondaryCtaUrl", type: "url", label: "Second button link", group: "Buttons" },
      { name: "imageId", type: "image", label: "Background image (desktop)", group: "Images" },
      { name: "mobileImageId", type: "image", label: "Background image (mobile)", group: "Images", help: "Portrait, close to square. Uses the desktop image when empty." },
      { name: "foregroundImageId", type: "image", label: "Foreground image", group: "Images", help: "Optional transparent PNG/WebP placed over the background on the right." },
      {
        name: "imagePosition", type: "select", label: "Image position", default: "focal", group: "Images",
        options: [
          { value: "focal", label: "Use the image’s focal point" },
          { value: "left", label: "Left" },
          { value: "center", label: "Center" },
          { value: "right", label: "Right" },
        ],
      },
      { name: "overlayOpacity", type: "number", label: "Overlay strength (%)", min: 0, max: 100, default: 60, group: "Appearance", help: "How strongly the image fades behind the text." },
      {
        name: "textColor", type: "select", label: "Text colour (desktop)", default: "LIGHT", group: "Appearance",
        options: [{ value: "DARK", label: "Dark text on a light fade" }, { value: "LIGHT", label: "Light text on a dark fade" }],
      },
      {
        name: "textAlign", type: "select", label: "Text alignment", default: "LEFT", group: "Appearance",
        options: [{ value: "LEFT", label: "Left" }, { value: "CENTER", label: "Center" }, { value: "RIGHT", label: "Right" }],
      },
      { name: "active", type: "boolean", label: "Active", default: true, group: "Schedule" },
      { name: "startAt", type: "datetime", label: "Show from", group: "Schedule", help: "Optional. Your local time." },
      { name: "endAt", type: "datetime", label: "Show until", group: "Schedule" },
      { ...order, group: "Schedule" },
    ],
  },
  sections: {
    key: "sections", model: "pageSection", label: "Homepage Sections", singular: "section",
    description: "Turn homepage sections on or off, change their order and edit their headings. The layout of each section is fixed so the design stays intact.",
    permission: "content.edit", titleField: "name", subtitleField: "heading", fixed: true,
    previewPath: () => "/",
    fields: [
      { name: "enabled", type: "boolean", label: "Show this section", default: true },
      {
        name: "type", type: "select", label: "Section type", required: true, locked: true,
        options: ["HERO", "TRUST", "PRODUCTS", "WHY", "INDUSTRIES", "CTA", "PROMOTIONS", "TESTIMONIALS", "ABOUT", "PROCESS"].map((v) => ({ value: v, label: v })),
      },
      { name: "name", type: "text", label: "Internal name", required: true, max: 80 },
      { name: "eyebrow", type: "text", label: "Eyebrow text", max: 80, when: { field: "type", in: ["PRODUCTS", "WHY", "INDUSTRIES", "TESTIMONIALS", "ABOUT", "PROCESS"] } },
      { name: "heading", type: "textarea", label: "Heading", max: 160, help: "Press Enter for a line break.", when: { field: "type", in: ["PRODUCTS", "WHY", "INDUSTRIES", "TESTIMONIALS", "ABOUT", "PROCESS"] } },
      { name: "highlight", type: "text", label: "Gold highlight", max: 80, help: highlightHelp, when: { field: "type", in: ["PRODUCTS", "WHY", "INDUSTRIES", "TESTIMONIALS", "ABOUT", "PROCESS"] } },
      { name: "description", type: "textarea", label: "Description", max: 400, when: { field: "type", in: ["PRODUCTS", "WHY", "INDUSTRIES", "TESTIMONIALS", "ABOUT", "PROCESS"] } },
      { name: "ctaLabel", type: "text", label: "Link / button label", max: 40, when: { field: "type", in: ["PRODUCTS", "WHY", "INDUSTRIES", "ABOUT"] } },
      { name: "ctaUrl", type: "url", label: "Link / button address", when: { field: "type", in: ["PRODUCTS", "WHY", "INDUSTRIES", "ABOUT"] } },
      { name: "imageId", type: "image", label: "Photo", when: { field: "type", in: ["ABOUT", "TESTIMONIALS"] }, help: "About: the photo on the left. Testimonials: the decoration on the right." },
      { name: "decorImageId", type: "image", label: "Botanical decoration", when: { field: "type", in: ["WHY", "CTA", "ABOUT", "TESTIMONIALS"] }, help: "About: shown at the right edge. Elsewhere: shown at the left edge." },
      {
        name: "background", type: "select", label: "Background", default: "default",
        when: { field: "type", in: ["TRUST", "PRODUCTS", "INDUSTRIES", "TESTIMONIALS", "ABOUT", "PROCESS"] },
        options: [{ value: "default", label: "As designed" }, { value: "ivory", label: "Ivory" }, { value: "cream", label: "Cream" }, { value: "white", label: "White" }],
      },
      order,
    ],
  },
  pages: {
    key: "pages", model: "page", label: "Website Content", singular: "page",
    description: "Headings, introductions and body text of every page. The homepage is edited under Homepage Sections and Hero & Banners.",
    permission: "content.edit", titleField: "title", subtitleField: "key", slugField: "key", systemKeys: SYSTEM_PAGES,
    previewPath: (d) => (d.key === "home" ? "/" : `/${d.key}`),
    fields: [
      { name: "title", type: "text", label: "Page name", required: true, max: 100 },
      { name: "key", type: "slug", label: "Address", required: true, locked: true, help: "The page appears at /address. It cannot be changed later." },
      { name: "eyebrow", type: "text", label: "Eyebrow text", max: 80 },
      { name: "heading", type: "textarea", label: "Heading", required: true, max: 160 },
      { name: "highlight", type: "text", label: "Gold highlight", max: 80, help: highlightHelp },
      { name: "intro", type: "textarea", label: "Introduction", max: 600 },
      { name: "body", type: "richtext", label: "Body" },
      { name: "imageId", type: "image", label: "Image" },
      { name: "ctaLabel", type: "text", label: "Button label", max: 40 },
      { name: "ctaUrl", type: "url", label: "Button link" },
      { name: "secondaryCtaLabel", type: "text", label: "Second button label", max: 40 },
      { name: "secondaryCtaUrl", type: "url", label: "Second button link" },
      { ...order, label: "Order in this list", help: undefined },
    ],
  },
  steps: {
    key: "steps", model: "step", label: "Steps & Partner Benefits", singular: "step",
    description: "The numbered steps on the homepage and the bulk order page, and the benefits on the distributor page.",
    permission: "content.edit", titleField: "title", subtitleField: "group", filterField: "group",
    previewPath: (d) => `/${STEP_GROUPS.find((g) => g.value === d.group)?.page ?? ""}`,
    fields: [
      { name: "group", type: "select", label: "Where it appears", required: true, default: "home", options: STEP_GROUPS.map(({ value, label }) => ({ value, label })) },
      { name: "title", type: "text", label: "Title", required: true, max: 120 },
      { name: "text", type: "textarea", label: "Text", max: 400 },
      order,
    ],
  },
  posts: {
    key: "posts", model: "blogPost", label: "Blogs", singular: "blog post",
    description: "Articles on the Blogs page.",
    permission: "content.edit", titleField: "title", subtitleField: "slug", imageField: "imageId", slugField: "slug",
    previewPath: (d) => `/blogs/${d.slug}`,
    fields: [
      { name: "title", type: "text", label: "Title", required: true, max: 160 },
      { name: "slug", type: "slug", label: "URL slug", required: true, help: "Appears in the address: /blogs/your-slug" },
      { name: "excerpt", type: "textarea", label: "Excerpt", max: 400, help: "Shown on the Blogs page." },
      { name: "body", type: "richtext", label: "Article" },
      { name: "imageId", type: "image", label: "Image" },
      order,
      ...seoFields.filter((f) => f.name !== "ogImageId"),
    ],
  },
  trust: {
    key: "trust", model: "trustIndicator", label: "Trust Indicators", singular: "trust indicator",
    description: "The strip directly below the hero. Four fit the design best.",
    permission: "content.edit", titleField: "label", subtitleField: "icon", previewPath: () => "/",
    fields: [
      { name: "label", type: "text", label: "Label", required: true, max: 60 },
      { name: "icon", type: "icon", label: "Icon", default: "gem" },
      order,
    ],
  },
  benefits: {
    key: "benefits", model: "benefit", label: "Benefits", singular: "benefit",
    description: "The icons in the “Why Nirusha?” section and on the About page.",
    permission: "content.edit", titleField: "label", subtitleField: "icon", previewPath: () => "/",
    fields: [
      { name: "label", type: "text", label: "Label", required: true, max: 60 },
      { name: "icon", type: "icon", label: "Icon", default: "award" },
      { name: "description", type: "textarea", label: "Description", max: 400, help: "Shown in the “Why Nirusha?” section and on the About page." },
      order,
    ],
  },
  testimonials: {
    key: "testimonials", model: "testimonial", label: "Testimonials", singular: "testimonial",
    description: "Genuine customer quotes. The homepage section stays hidden until one is published and the section is switched on.",
    permission: "content.edit", titleField: "name", subtitleField: "company", imageField: "imageId", previewPath: () => "/",
    fields: [
      { name: "name", type: "text", label: "Customer name", required: true, max: 100 },
      { name: "company", type: "text", label: "Company / role", max: 120 },
      { name: "quote", type: "textarea", label: "Quote", required: true, max: 800 },
      { name: "imageId", type: "image", label: "Photo or logo" },
      order,
    ],
  },
  faqs: {
    key: "faqs", model: "fAQ", label: "FAQ Management", singular: "question",
    description: "Questions and answers on the FAQ page.",
    permission: "content.edit", titleField: "question", subtitleField: "category", previewPath: () => "/faq",
    fields: [
      { name: "question", type: "text", label: "Question", required: true, max: 240 },
      { name: "answer", type: "richtext", label: "Answer", required: true },
      { name: "category", type: "text", label: "Category", max: 60, default: "General" },
      order,
    ],
  },
  navigation: {
    key: "navigation", model: "navigationItem", label: "Navigation", singular: "link",
    description: "Header menu, dropdown entries and footer links.",
    permission: "content.edit", titleField: "label", subtitleField: "url", filterField: "location", previewPath: () => "/",
    fields: [
      { name: "label", type: "text", label: "Label", required: true, max: 60 },
      { name: "url", type: "url", label: "Link", required: true },
      {
        name: "location", type: "select", label: "Location", required: true, default: "HEADER",
        options: [
          { value: "HEADER", label: "Header menu" },
          { value: "FOOTER_QUICK", label: "Footer: quick links" },
          { value: "FOOTER_SUPPORT", label: "Footer: support" },
          { value: "FOOTER_LEGAL", label: "Footer: legal" },
        ],
      },
      { name: "parentId", type: "relation", relation: "navigation", label: "Dropdown of", when: { field: "location", in: ["HEADER"] }, help: "Choose a top-level link to place this one in its dropdown." },
      { name: "enabled", type: "boolean", label: "Enabled", default: true },
      { name: "newTab", type: "boolean", label: "Open in a new tab" },
      order,
    ],
  },
  seo: {
    key: "seo", model: "sEOSettings", label: "SEO Settings", singular: "SEO entry",
    description: "Search and sharing details for the main pages. Products, categories and industries carry their own SEO fields.",
    permission: "settings.manage", titleField: "name", subtitleField: "seoTitle", fixed: true,
    previewPath: (d) => (d.pageKey === "home" ? "/" : `/${d.pageKey}`),
    fields: [
      { name: "name", type: "text", label: "Page", required: true, locked: true },
      { name: "pageKey", type: "slug", label: "Address", required: true, locked: true },
      ...seoFields.map((f) => ({ ...f, group: undefined })),
      { ...order, label: "Order in this list", help: undefined },
    ],
  },
  footer: {
    key: "footer", model: "footerSettings", label: "Footer Management", singular: "footer", singleton: "footer",
    description: "Footer logo, texts, social profiles and newsletter wording. Links are managed under Navigation.",
    permission: "content.edit", titleField: "copyright", previewPath: () => "/",
    fields: [
      { name: "logoId", type: "image", label: "Footer logo", help: "Light version, for dark backgrounds." },
      { name: "decorImageId", type: "image", label: "Botanical decoration" },
      { name: "description", type: "textarea", label: "Company description", max: 300 },
      { name: "copyright", type: "text", label: "Copyright line", max: 160 },
      { name: "quickLinksHeading", type: "text", label: "Quick links heading", max: 40, group: "Headings" },
      { name: "supportHeading", type: "text", label: "Support heading", max: 40, group: "Headings" },
      { name: "socialHeading", type: "text", label: "Social heading", max: 40, group: "Headings" },
      { name: "facebookUrl", type: "url", label: "Facebook", group: "Social profiles", help: "The icon becomes clickable once an address is entered." },
      { name: "instagramUrl", type: "url", label: "Instagram", group: "Social profiles" },
      { name: "youtubeUrl", type: "url", label: "YouTube", group: "Social profiles" },
      { name: "linkedinUrl", type: "url", label: "LinkedIn", group: "Social profiles" },
      { name: "newsletterHeading", type: "text", label: "Heading", max: 80, group: "Newsletter" },
      { name: "newsletterPlaceholder", type: "text", label: "Input placeholder", max: 60, group: "Newsletter" },
      { name: "newsletterConsent", type: "text", label: "Consent note", max: 240, group: "Newsletter", help: "Shown under the field once the visitor uses it, and stored with each subscription." },
      { name: "newsletterSuccess", type: "text", label: "Success message", max: 160, group: "Newsletter" },
    ],
  },
  site: {
    key: "site", model: "siteSettings", label: "Website Settings", singular: "settings", singleton: "site",
    description: "Logos, the header button, contact details and shared labels.",
    permission: "settings.manage", titleField: "siteName", previewPath: () => "/contact",
    fields: [
      { name: "siteName", type: "text", label: "Company name", required: true, max: 100 },
      { name: "headerLogoId", type: "image", label: "Header logo", group: "Logos" },
      { name: "mobileLogoId", type: "image", label: "Mobile header logo", group: "Logos", help: "Uses the header logo when empty." },
      { name: "headerCtaLabel", type: "text", label: "Header button label", max: 40, group: "Header" },
      { name: "headerCtaUrl", type: "url", label: "Header button link", group: "Header" },
      { name: "viewDetailsLabel", type: "text", label: "Product card link label", max: 40, group: "Header" },
      { name: "email", type: "email", label: "Email", group: "Contact details", help: "Empty details are simply not shown on the website." },
      { name: "phone", type: "text", label: "Phone", max: 40, group: "Contact details" },
      { name: "whatsapp", type: "text", label: "WhatsApp number", max: 40, group: "Contact details", help: "With country code." },
      { name: "address", type: "textarea", label: "Address", max: 400, group: "Contact details" },
      { name: "businessHours", type: "textarea", label: "Business hours", max: 300, group: "Contact details" },
      { name: "companyInfo", type: "richtext", label: "Company information", group: "Contact details", help: "Registration, tax numbers and similar. Shown on the contact page." },
      { name: "enquirySuccess", type: "textarea", label: "Message after an enquiry is sent", max: 300, group: "Forms" },
    ],
  },
};

export function getCollection(key: string): Collection | null {
  return Object.hasOwn(COLLECTIONS, key) ? COLLECTIONS[key] : null;
}

function emptyValue(f: Field): unknown {
  if (f.default !== undefined) return f.default;
  switch (f.type) {
    case "boolean": return false;
    case "number": return 0;
    case "gallery": case "list": case "specs": return [];
    case "image": case "relation": case "datetime": return null;
    case "select": return f.options?.[0]?.value ?? "";
    default: return "";
  }
}

export function defaultsFor(collection: Collection): Record<string, unknown> {
  return Object.fromEntries(collection.fields.map((f) => [f.name, emptyValue(f)]));
}
