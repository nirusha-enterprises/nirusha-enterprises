/**
 * Initial content. Every statement comes from the supplied website reference.
 * Anything the reference does not answer (contact details, specifications, policies…) is left empty
 * and listed on the admin dashboard under "Needs your input".
 */
export const media = [
  { key: "logo-dark", file: "logo-dark.png", title: "Header logo", alt: "Nirusha Enterprises", category: "logos" },
  { key: "logo-gold", file: "logo-gold.png", title: "Mobile header logo", alt: "Nirusha Enterprises", category: "logos" },
  { key: "logo-light", file: "logo-light.png", title: "Footer logo", alt: "Nirusha Enterprises", category: "logos" },
  { key: "hero", file: "hero-desktop.png", title: "Hero – desktop", alt: "Folded white hand towels, a paper roll and a Nirusha Enterprises tissue box on a marble table", category: "banners" },
  { key: "hero-mobile", file: "hero-mobile.png", title: "Hero – mobile", alt: "Nirusha Enterprises tissue box on a marble table", category: "banners" },
  { key: "tissue", file: "tissue.png", title: "Flowing tissue paper", alt: "", category: "decoration" },
  { key: "leaves", file: "leaves.png", title: "Botanical leaves", alt: "", category: "decoration" },
  { key: "office", file: "office-why.jpg", title: "Office meeting room", alt: "Bright meeting room with a white table", category: "interiors", focalY: 70 },
  ...[
    ["toilet-rolls", "Toilet rolls", "Three white toilet rolls"],
    ["hand-towels", "Hand towels", "Stack of folded white hand towels"],
    ["napkins", "Napkins", "Neat stack of white napkins"],
    ["facial-tissues", "Facial tissues", "White box of facial tissues"],
    ["kitchen-towels", "Kitchen towels", "White kitchen towel roll"],
  ].flatMap(([key, title, alt]) => [
    { key: `${key}-square`, file: `p-${key}-square.png`, title: `${title} – square`, alt, category: "products" },
    { key: `${key}-card`, file: `p-${key}-card.png`, title: `${title} – card`, alt, category: "products", mobile: `${key}-square` },
  ]),
  ...[
    ["hotels", "Hotel room"], ["offices", "Office meeting table"], ["restaurants", "Restaurant interior"],
    ["hospitals", "Hospital corridor"], ["retailers", "Shop aisle"], ["schools", "Library shelves"],
  ].map(([key, alt]) => ({ key: `industry-${key}`, file: `industry-${key}.jpg`, title: alt, alt, category: "industries" })),
] as { key: string; file: string; title: string; alt: string; category: string; focalX?: number; focalY?: number; mobile?: string }[];

export const categories = [
  { name: "Washroom", slug: "washroom" },
  { name: "Table & Kitchen", slug: "table-kitchen" },
  { name: "Facial Tissues", slug: "facial-tissues" },
];

export const products = [
  { name: "Toilet Rolls", slug: "toilet-rolls", shortDescription: "Soft & Strong", category: "washroom", text: "Soft and strong toilet rolls for businesses that value quality and care." },
  { name: "Hand Towels", slug: "hand-towels", shortDescription: "Quick Drying", category: "washroom", text: "Quick-drying hand towels for business washrooms." },
  { name: "Napkins", slug: "napkins", shortDescription: "Perfect for Service", category: "table-kitchen", text: "Neatly stacked napkins, perfect for service." },
  { name: "Facial Tissues", slug: "facial-tissues", shortDescription: "Gentle & Soft", category: "facial-tissues", text: "Gentle and soft facial tissues in a box that suits reception desks, rooms and meeting tables." },
  { name: "Kitchen Towels", slug: "kitchen-towels", shortDescription: "Absorbent & Durable", category: "table-kitchen", text: "Absorbent and durable kitchen towels for everyday professional use." },
];

export const industries = [
  { name: "Hotels & Hospitality", slug: "hotels-hospitality", icon: "bed", image: "industry-hotels" },
  { name: "Offices & Corporates", slug: "offices-corporates", icon: "building-2", image: "industry-offices" },
  { name: "Restaurants, Cafés & Caterers", slug: "restaurants-cafes-caterers", icon: "utensils", image: "industry-restaurants" },
  { name: "Hospitals & Clinics", slug: "hospitals-clinics", icon: "cross", image: "industry-hospitals" },
  { name: "Retailers & Distributors", slug: "retailers-distributors", icon: "shopping-cart", image: "industry-retailers" },
  { name: "Schools, Colleges & Institutions", slug: "schools-colleges-institutions", icon: "graduation-cap", image: "industry-schools" },
];

export const trust = [["Premium Quality", "gem"], ["On-Time Delivery", "truck"], ["Trusted by Businesses", "shield-check"], ["Dedicated Support", "headset"]];
export const benefits = [["Consistent Quality", "award"], ["Reliable Supply", "handshake"], ["Competitive Pricing", "hand-coins"], ["Long-Term Partnership", "chart"]];

export const faqs = [
  { question: "Which products do you offer?", answer: "<p>Our range covers toilet rolls, hand towels, napkins, facial tissues and kitchen towels. See the <a href=\"/products\">product pages</a> for details.</p>" },
  { question: "How do I request a quote?", answer: "<p>Use the <a href=\"/contact\">enquiry form</a> and tell us which products and quantities you need. We will reply with a quote.</p>" },
  { question: "Which kinds of businesses do you supply?", answer: "<p>Hotels, offices, restaurants, cafés and caterers, hospitals and clinics, retailers and distributors, and schools, colleges and institutions. See <a href=\"/industries\">industries we serve</a>.</p>" },
];

export const pages = [
  { key: "home", title: "Home", heading: "Home" },
  { key: "about", title: "About", eyebrow: "About us", heading: "A Trusted Partner for Your Business Growth", highlight: "Your Business Growth", intro: "Hygiene essentials for a cleaner, healthier tomorrow.", body: "<p>Nirusha Enterprises supplies premium hygiene paper products to businesses that value quality and care: toilet rolls, hand towels, napkins, facial tissues and kitchen towels.</p><p>We work with hotels, offices, restaurants, hospitals, retailers and educational institutions, and focus on consistent quality, reliable supply, competitive pricing and long-term partnership.</p>", image: "office", ctaLabel: "Request a Quote", ctaUrl: "/contact" },
  { key: "products", title: "Products", eyebrow: "Our products", heading: "Complete Range for Your Business", intro: "Premium toilet rolls, hand towels, napkins and more for businesses that value quality and care." },
  { key: "industries", title: "Industries", eyebrow: "Industries we serve", heading: "Trusted Across Multiple Sectors" },
  { key: "partner-with-us", title: "Partner With Us", heading: "Partner With Us", intro: "We are looking for long-term partnerships with retailers, distributors and businesses.", body: "<p>Tell us about your business, the products you are interested in and the quantities you expect. We will get back to you to discuss how we can work together.</p>", ctaLabel: "Get in touch", ctaUrl: "/contact" },
  { key: "faq", title: "FAQ", eyebrow: "Support", heading: "Frequently Asked Questions" },
  { key: "contact", title: "Contact", eyebrow: "Contact", heading: "Request a Quote", highlight: "Quote", intro: "Tell us what you need and how much of it. We will get back to you with an offer." },
  { key: "shipping-info", title: "Shipping Info", heading: "Shipping Info" },
  { key: "returns", title: "Returns", heading: "Returns" },
  { key: "privacy-policy", title: "Privacy Policy", heading: "Privacy Policy" },
  { key: "terms-of-use", title: "Terms of Use", heading: "Terms of Use" },
];

export const sections = [
  { type: "HERO", name: "Hero" },
  { type: "TRUST", name: "Trust indicators" },
  { type: "PRODUCTS", name: "Products", eyebrow: "Our Products", heading: "Complete Range for Your Business", ctaLabel: "Customer Favorites", ctaUrl: "/products" },
  { type: "PROMOTIONS", name: "Promotional banners" },
  { type: "WHY", name: "Why Nirusha", eyebrow: "Why Nirusha?", heading: "A Trusted Partner for\nYour Business Growth", ctaLabel: "Learn More", ctaUrl: "/about", image: "office", decorImage: "leaves" },
  { type: "INDUSTRIES", name: "Industries we serve", eyebrow: "Industries We Serve", heading: "Trusted Across Multiple Sectors" },
  { type: "TESTIMONIALS", name: "Testimonials", enabled: false, eyebrow: "Testimonials", heading: "What Our Customers Say" },
  { type: "CTA", name: "Final call-to-action", decorImage: "leaves" },
] as const;

export const navigation = {
  HEADER: [
    { label: "Home", url: "/" },
    { label: "About", url: "/about", children: [["Our company", "/about"], ["Why Nirusha", "/about#benefits"]] },
    { label: "Products", url: "/products", children: "products" },
    { label: "Industries", url: "/industries", children: "industries" },
    { label: "Partner With Us", url: "/partner-with-us", children: [["Become a partner", "/partner-with-us"], ["Request a quote", "/contact"]] },
    { label: "FAQ", url: "/faq" },
    { label: "Contact", url: "/contact" },
  ],
  FOOTER_QUICK: [["Home", "/"], ["About", "/about"], ["Products", "/products"], ["Industries", "/industries"]],
  FOOTER_SUPPORT: [["FAQ", "/faq"], ["Contact", "/contact"], ["Shipping Info", "/shipping-info"], ["Returns", "/returns"]],
  FOOTER_LEGAL: [["Privacy Policy", "/privacy-policy"], ["Terms of Use", "/terms-of-use"], ["Sitemap", "/sitemap"]],
} as const;
