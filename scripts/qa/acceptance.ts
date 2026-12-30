/**
 * The 25 admin acceptance tests, run through the real interface in Chrome.
 * They change content and images, so they only run against a database whose name contains "test".
 * See "Testing" in README.md. Usage: npm run test:acceptance
 */
import "dotenv/config";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright-core";
import sharp from "sharp";
import { hashPassword } from "../../lib/auth/password";
import { prisma } from "../../lib/db";

const BASE = process.env.BASE_URL || "http://localhost:3100";
const OUT = "qa-output";
if (!/test/i.test(new URL(process.env.DATABASE_URL!).pathname)) throw new Error('Refusing to run: the database name must contain "test".');

type Asset = { id: string; storageKey: string; title: string };
const results: { n: number; title: string; ok: boolean; note: string }[] = [];
const assert = (ok: unknown, message: string) => { if (!ok) throw new Error(message); };

let browser: Browser;
let admin: Page;
let site: Page;

async function test(n: number, title: string, fn: () => Promise<string | void>) {
  try {
    results.push({ n, title, ok: true, note: (await fn()) || "" });
  } catch (e) {
    results.push({ n, title, ok: false, note: (e as Error).message.split("\n").slice(0, 3).join(" ") });
    await admin.screenshot({ path: `${OUT}/fail-${n}.png` }).catch(() => {});
  }
  const r = results.at(-1)!;
  console.log(`${r.ok ? "PASS" : "FAIL"} ${String(n).padStart(2)}. ${title}${r.note ? ` (${r.note})` : ""}`);
}

// --- Helpers ------------------------------------------------------------------

async function user(role: string) {
  const email = `${role}-${randomBytes(4).toString("hex")}@example.test`;
  const password = randomBytes(15).toString("base64url");
  const { id } = await prisma.role.findUniqueOrThrow({ where: { key: role } });
  await prisma.adminUser.create({ data: { email, name: `QA ${role}`, passwordHash: await hashPassword(password), roleId: id } });
  return { email, password };
}
async function signIn(role: string): Promise<BrowserContext> {
  const { email, password } = await user(role);
  const context = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  const page = await context.newPage();
  await page.goto(`${BASE}/admin`);
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click("button:has-text('Sign in')");
  await page.waitForURL("**/admin/dashboard");
  await page.close();
  return context;
}

let shade = 0;
const image = (width: number, height: number, name: string) =>
  sharp({ create: { width, height, channels: 3, background: { r: (shade += 23) % 200, g: 130, b: 170 } } }).png().toBuffer().then((buffer) => ({ name: `${name}.png`, mimeType: "image/png", buffer }));

async function open(collection: string, title?: string) {
  await admin.goto(`${BASE}/admin/${collection}`, { waitUntil: "networkidle" });
  if (!title) return;
  await admin.locator("[data-row] a", { hasText: new RegExp(`^\\s*${title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`) }).first().click();
  await admin.waitForSelector("[aria-label=Publishing]");
}
const fill = (name: string, value: string) => admin.fill(`#f-${name}`, value);
async function pick(label: string, file: Awaited<ReturnType<typeof image>>): Promise<Asset> {
  await admin.locator(`button[aria-label="Change ${label}"], button[aria-label="Choose ${label}"]`).click();
  const response = admin.waitForResponse((r) => r.url().endsWith("/api/admin/media"));
  await admin.locator("dialog[open] input[type=file]").setInputFiles(file);
  const { asset } = (await (await response).json()) as { asset: Asset };
  await admin.click(`dialog [data-media="${asset.id}"]`);
  await admin.locator("dialog[open]").waitFor({ state: "detached" });
  return asset;
}
async function press(button: string) {
  const before = await admin.locator("[data-toast]").count();
  await admin.click(`[aria-label=Publishing] button:has-text("${button}")`);
  await admin.waitForFunction((n) => document.querySelectorAll("[data-toast]").length > n, before);
  const toast = admin.locator("[data-toast]").last();
  assert((await toast.getAttribute("data-toast")) === "ok", `“${button}” failed: ${await toast.textContent()}`);
  await admin.waitForFunction(() => ![...document.querySelectorAll("[aria-label=Publishing] button")].some((b) => b.textContent?.includes("Working")));
}
const publish = () => press("Save and publish");
async function rowAction(label: string, confirm?: string) {
  const before = await admin.locator("[data-toast]").count();
  await admin.click(`button[aria-label="${label}"]`);
  if (confirm) await admin.click(`dialog button:has-text("${confirm}")`);
  await admin.waitForFunction((n) => document.querySelectorAll("[data-toast]").length > n, before);
  const toast = admin.locator("[data-toast]").last();
  assert((await toast.getAttribute("data-toast")) === "ok", `“${label}” failed: ${await toast.textContent()}`);
  await admin.waitForLoadState("networkidle");
}
async function visit(path = "/", width = 1440) {
  await site.setViewportSize({ width, height: width < 768 ? 844 : 900 });
  // Not "networkidle": Next.js leaves prefetched links unread, which Chrome counts as open requests.
  const r = await site.goto(BASE + path, { waitUntil: "load" });
  await site.waitForTimeout(500);
  return r!.status();
}
/** The file the browser really chose, not just what the markup offers. */
const shown = (selector: string) => site.locator(`${selector} img`).first().evaluate((i: HTMLImageElement) => ({ src: decodeURIComponent(i.currentSrc), ok: i.naturalWidth > 0 }));
async function expectImage(selector: string, asset: Asset) {
  await site.locator(selector).first().scrollIntoViewIfNeeded();
  await site.waitForFunction((s) => document.querySelector<HTMLImageElement>(`${s} img`)?.naturalWidth, selector);
  const i = await shown(selector);
  assert(i.src.includes(asset.storageKey) && i.ok, `${selector} does not show the new image`);
}
const bodyText = async () => (await site.locator("body").innerText()).replace(/\s+/g, " ");
async function expectText(...texts: string[]) {
  const all = (await bodyText()).toLowerCase();
  for (const t of texts) assert(all.includes(t.replace(/\s+/g, " ").toLowerCase()), `“${t}” is not on the page`);
}
const productNames = () => site.locator(".carousel h3").allInnerTexts();

// --- Tests --------------------------------------------------------------------

async function main() {
  await mkdir(OUT, { recursive: true });
  browser = await chromium.launch({ channel: "chrome" });
  const owner = await signIn("owner");
  admin = await owner.newPage();
  site = await (await browser.newContext()).newPage();
  const problems: string[] = [];
  for (const p of [admin, site]) {
    p.on("pageerror", (e) => problems.push(`${p.url()} ${e.message}`));
    p.on("console", (m) => m.type() === "error" && problems.push(`${p.url()} ${m.text()}`));
  }

  let desktopHero!: Asset;
  await test(1, "Replace the desktop hero image", async () => {
    await open("banners", "Main hero");
    desktopHero = await pick("Background image (desktop)", await image(2560, 848, "qa-hero-desktop"));
    await publish();
    await visit("/", 1440);
    await expectImage(".hero-media", desktopHero);
  });
  await test(2, "Replace the mobile hero image separately", async () => {
    await open("banners", "Main hero");
    const mobile = await pick("Background image (mobile)", await image(1170, 1240, "qa-hero-mobile"));
    await publish();
    await visit("/", 390);
    await expectImage(".hero-media", mobile);
    await visit("/", 1440);
    await expectImage(".hero-media", desktopHero);
  });
  await test(3, "Edit every homepage heading and paragraph", async () => {
    const texts: string[] = [];
    const edit = async (collection: string, title: string, fields: string[], multi: Record<string, string> = {}) => {
      await open(collection, title);
      for (const f of fields) {
        const value = multi[f] ?? `QA ${f} ${title}`.slice(0, 58);
        await fill(f, value);
        texts.push(value);
      }
      await publish();
    };
    await edit("banners", "Main hero", ["eyebrow", "title", "subtitle", "description"]);
    await edit("banners", "Final call-to-action", ["title", "description"]);
    await edit("sections", "Products", ["eyebrow", "heading", "description"]);
    await edit("sections", "Why Nirusha", ["eyebrow", "heading", "description"]);
    await edit("sections", "Industries we serve", ["eyebrow", "heading", "description"]);
    // Switched off by default; the strip has to be visible to check its labels.
    await open("sections", "Trust indicators");
    await admin.check("#f-enabled");
    await publish();
    for (const t of ["Premium Quality", "On-Time Delivery", "Trusted by Businesses", "Dedicated Support"]) await edit("trust", t, ["label"]);
    for (const t of ["CONSISTENCY THAT COUNTS", "SUPPLY YOU CAN COUNT ON", "PRICING WITHOUT SURPRISES", "ONE PARTNER. EVERYDAY ESSENTIALS."]) await edit("benefits", t, ["label", "description"]);
    await visit();
    await expectText(...texts);
    return `${texts.length} texts`;
  });
  await test(4, "Change button labels and destinations", async () => {
    const check: [string, string][] = [];
    const edit = async (collection: string, title: string, prefix: string, label: string, url: string) => {
      await open(collection, title);
      await fill(`${prefix}Label`, label);
      await fill(`${prefix}Url`, url);
      await publish();
      check.push([label, url]);
    };
    await edit("banners", "Main hero", "cta", "QA hero one", "/about");
    await edit("banners", "Main hero", "secondaryCta", "QA hero two", "/faq");
    await edit("banners", "Final call-to-action", "cta", "QA final", "/partner-with-us");
    await edit("sections", "Products", "cta", "QA favourites", "/products/favorites");
    await edit("sections", "Why Nirusha", "cta", "QA learn", "/industries");
    await admin.goto(`${BASE}/admin/site`, { waitUntil: "networkidle" });
    await fill("headerCtaLabel", "QA quote");
    await fill("headerCtaUrl", "/contact");
    await publish();
    check.push(["QA quote", "/contact"]);
    await visit();
    for (const [label, url] of check) assert((await site.locator(`a:has-text("${label}")`).first().getAttribute("href")) === url, `${label} does not lead to ${url}`);
    await site.click('a:has-text("QA learn")');
    await site.waitForURL(`**/industries`);
  });
  await test(5, "Replace all five product images", async () => {
    const products = ["Toilet Rolls", "Hand Towels", "Napkins", "Facial Tissues", "Kitchen Towels"];
    const assets: Asset[] = [];
    for (const p of products) {
      await open("products", p);
      assets.push(await pick("Main image", await image(1500, 618, `qa-${p.toLowerCase().replace(" ", "-")}`)));
      await publish();
    }
    await visit();
    for (const [i, p] of products.entries()) {
      const card = site.locator(".carousel h3", { hasText: p }).locator("xpath=ancestor::*[.//img][1]");
      const src = decodeURIComponent(await card.locator("img").first().evaluate((x: HTMLImageElement) => x.currentSrc));
      assert(src.includes(assets[i].storageKey), `${p} does not show the new image`);
    }
  });
  await test(6, "Add, edit, archive and publish products", async () => {
    await open("products/new");
    await fill("name", "QA Roll Towels");
    assert((await admin.inputValue("#f-slug")) === "qa-roll-towels", "The address was not suggested from the name");
    await fill("shortDescription", "First text");
    await admin.locator(".tiptap").fill("Formatted text");
    await admin.keyboard.press("Control+a");
    await admin.click("button[aria-label=Bold]");
    await admin.click("button:has-text('Add specification')");
    await admin.fill('[aria-label="Specification 1 name"]', "QA name");
    await admin.fill('[aria-label="Specification 1 value"]', "QA value");
    await pick("Main image", await image(1500, 618, "qa-new"));
    await press("Save draft");
    await admin.waitForURL(/products\/(?!new)/);
    assert((await visit("/products/qa-roll-towels")) === 404, "An unpublished product is reachable");
    await admin.waitForSelector("[aria-label=Publishing] button:has-text('Publish'):not(:disabled)");
    await press("Publish");
    assert((await visit("/products/qa-roll-towels")) === 200, "The published product is not reachable");
    await expectText("First text", "Formatted text", "QA name", "QA value");
    assert(await site.locator(".rich strong").count(), "Bold formatting was lost");
    await open("products", "QA Roll Towels");
    await fill("shortDescription", "Second text");
    await publish();
    await visit("/products/qa-roll-towels");
    await expectText("Second text");
    await open("products");
    await rowAction("Archive QA Roll Towels", "Archive");
    assert((await visit("/products/qa-roll-towels")) === 404, "The archived product is still reachable");
    await admin.selectOption("select[aria-label=Status]", "archived");
    await rowAction("Restore QA Roll Towels");
    await open("products");
    await rowAction("Publish QA Roll Towels");
    assert((await visit("/products/qa-roll-towels")) === 200, "The restored product is not reachable");
  });
  await test(7, "Change product order", async () => {
    await visit();
    const before = await productNames();
    await open("products");
    await rowAction(`Move ${before[0]} down`);
    await visit();
    assert((await productNames())[0] === before[0], "The order changed before publishing");
    await admin.click("button:has-text('Publish changes')");
    await admin.locator("[data-toast]", { hasText: "published" }).waitFor();
    await visit();
    const after = await productNames();
    assert(after[0] === before[1] && after[1] === before[0], `Order is ${after.join(", ")}`);
    return `${before[0]} ↔ ${before[1]}`;
  });
  await test(8, "Update all six industry images", async () => {
    const names = ["Hotels & Hospitality", "Offices & Corporates", "Restaurants, Cafés & Caterers", "Hospitals & Clinics", "Retailers & Distributors", "Schools, Colleges & Institutions"];
    const assets: Asset[] = [];
    for (const n of names) {
      await open("industries", n);
      assets.push(await pick("Image", await image(1600, 1000, "qa-industry")));
      await publish();
    }
    await visit();
    for (const [i, a] of assets.entries()) await expectImage(`.ind-grid li:nth-child(${i + 1})`, a);
  });
  await test(9, "Add, edit and reorder industries", async () => {
    await open("industries/new");
    await fill("name", "QA Gyms");
    await admin.click("[role=radio][aria-label=dumbbell]");
    await fill("sortOrder", "99");
    await publish();
    await admin.waitForURL(/industries\/(?!new)/);
    await open("industries", "QA Gyms");
    await fill("name", "QA Fitness Studios");
    await publish();
    await open("industries");
    await rowAction("Move QA Fitness Studios up");
    await admin.click("button:has-text('Publish changes')");
    await admin.locator("[data-toast]", { hasText: "change(s) published" }).waitFor();
    await visit();
    const names = (await site.locator(".ind-grid .label").allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim());
    assert(names.length === 7 && names[5] === "QA Fitness Studios", `Industries: ${names.join(" | ")}`);
    await open("industries");
    await rowAction("Archive QA Fitness Studios", "Archive");
  });
  await test(10, "Replace header and footer logos", async () => {
    await admin.goto(`${BASE}/admin/site`, { waitUntil: "networkidle" });
    const header = await pick("Header logo", await image(792, 240, "qa-logo-header"));
    const mobile = await pick("Mobile header logo", await image(792, 240, "qa-logo-mobile"));
    await publish();
    await admin.goto(`${BASE}/admin/footer`, { waitUntil: "networkidle" });
    const footer = await pick("Footer logo", await image(792, 240, "qa-logo-footer"));
    await publish();
    await visit();
    await expectImage(".header .logo.desk", header);
    await expectImage(".footer .logo", footer);
    await visit("/", 390);
    await expectImage(".header .logo.mob", mobile);
  });
  await test(11, "Update footer text and social links", async () => {
    await admin.goto(`${BASE}/admin/footer`, { waitUntil: "networkidle" });
    await fill("description", "QA footer description");
    await fill("copyright", "QA copyright line");
    await fill("instagramUrl", "https://www.instagram.com/example");
    await publish();
    await visit();
    await expectText("QA footer description", "QA copyright line");
    assert((await site.locator('.footer a[aria-label="Instagram"]').getAttribute("href")) === "https://www.instagram.com/example", "The Instagram link is missing");
    await open("navigation/new");
    await fill("label", "QA footer link");
    await fill("url", "/about");
    await admin.selectOption("#f-location", "FOOTER_QUICK");
    await publish();
    await visit();
    assert(await site.locator('.footer a:has-text("QA footer link")').count(), "The new footer link is missing");
  });
  await test(12, "Add and manage promotional banners", async () => {
    await open("banners/new");
    await fill("name", "QA promotion");
    await fill("title", "QA promotion title");
    await fill("ctaLabel", "QA promotion button");
    await fill("ctaUrl", "/products");
    await pick("Background image (desktop)", await image(1600, 600, "qa-promo"));
    await publish();
    await admin.waitForURL(/banners\/(?!new)/);
    await visit();
    await expectText("QA promotion title");
    await open("banners", "QA promotion");
    await fill("startAt", "2099-01-01T09:00");
    await publish();
    await visit();
    assert(!(await bodyText()).includes("QA promotion title"), "A banner scheduled for later is visible");
    await open("banners", "QA promotion");
    await fill("startAt", "");
    await publish();
    await visit();
    await expectText("QA promotion title");
    await open("banners");
    await rowAction("Unpublish QA promotion", "Unpublish");
    await visit();
    assert(!(await bodyText()).includes("QA promotion title"), "The unpublished banner is still visible");
    await open("banners");
    await rowAction("Duplicate QA promotion");
    await admin.waitForURL(/banners\/.+/);
  });
  await test(13, "Switch homepage sections on and off and reorder them", async () => {
    const order = () => site.evaluate(() => [...document.querySelectorAll("main > section, main > div > section")].map((s) => s.className.split(" ")[0]));
    await visit();
    const before = await order();
    await open("sections", "Trust indicators");
    await admin.uncheck("#f-enabled");
    await publish();
    await visit();
    assert(!(await order()).includes("trust"), "The hidden section is still visible");
    await open("sections", "Trust indicators");
    await admin.check("#f-enabled");
    await publish();
    await open("sections");
    await rowAction("Move Industries we serve up");
    await admin.click("button:has-text('Publish changes')");
    await admin.locator("[data-toast]", { hasText: "change(s) published" }).waitFor();
    await visit();
    const moved = await order();
    assert(moved.indexOf("industries") < moved.indexOf("why") && before.indexOf("industries") > before.indexOf("why"), `Order: ${moved.join(", ")}`);
    await open("sections");
    await rowAction("Move Industries we serve down");
    await admin.click("button:has-text('Publish changes')");
    await admin.locator("[data-toast]", { hasText: "change(s) published" }).waitFor();
  });

  await test(14, "Save a draft without changing the public site", async () => {
    await open("products", "Napkins");
    await fill("headline", "QA secret draft");
    await press("Save draft");
    for (const path of ["/", "/products", "/products/napkins"]) {
      await visit(path);
      assert(!(await bodyText()).includes("QA secret draft"), `The draft is visible on ${path}`);
    }
  });
  await test(15, "Preview a draft securely", async () => {
    await admin.click("[aria-label=Publishing] button:has-text('Preview')");
    const frame = admin.frameLocator("iframe");
    await frame.getByText("QA secret draft").first().waitFor();
    await admin.click("dialog button:has-text('Mobile')");
    assert((await admin.locator("iframe").evaluate((f: HTMLIFrameElement) => f.contentWindow!.innerWidth)) === 390, "The mobile preview is not 390px wide");
    const cookies = (await owner.cookies()).filter((c) => c.name !== "nirusha_admin");
    assert(cookies.some((c) => c.name.includes("prerender")), "Draft mode was not active");
    // A copied draft cookie without an admin session must reveal nothing.
    const thief = await browser.newContext();
    await thief.addCookies(cookies);
    const page = await thief.newPage();
    await page.goto(`${BASE}/products/napkins`);
    assert(!(await page.locator("body").innerText()).includes("QA secret draft"), "A leaked preview cookie shows the draft");
    await page.goto(`${BASE}/api/preview?path=/products/napkins`);
    assert(page.url().includes("/admin/login"), "Preview opens without signing in");
    await thief.close();
    await admin.click("dialog button[aria-label=Close]");
  });
  await test(16, "Publishing makes the change public", async () => {
    await admin.goto(admin.url(), { waitUntil: "networkidle" });
    await press("Publish");
    await visit("/products/napkins");
    await expectText("QA secret draft");
  });
  await test(17, "Changes persist after a refresh", async () => {
    await site.reload();
    await expectText("QA secret draft");
    await admin.reload({ waitUntil: "networkidle" });
    assert((await admin.inputValue("#f-headline")) === "QA secret draft", "The admin form lost the change");
    // Restoring a version brings the earlier text back as a draft only. The first version is from before the headline existed.
    await admin.click("summary:has-text('Version history')");
    await admin.locator("details li button:has-text('Restore')").last().click();
    await admin.click("dialog button:has-text('Restore')");
    await admin.locator("[data-toast]", { hasText: "Version loaded" }).waitFor();
    await admin.waitForFunction(() => document.querySelector<HTMLInputElement>("#f-shortDescription")?.value === "Perfect for Service" && document.querySelector<HTMLInputElement>("#f-headline")?.value === "");
    await press("Publish");
    return "including version restore";
  });

  await test(18, "Unauthorised users cannot reach admin routes or mutations", async () => {
    const anonymous = await browser.newContext();
    const page = await anonymous.newPage();
    const paths = ["dashboard", "products", "products/new", "media", "enquiries", "newsletter", "users", "audit", "site", "seo", "account"];
    for (const p of paths) {
      await page.goto(`${BASE}/admin/${p}`);
      await page.waitForURL("**/admin/login", { timeout: 5000 }).catch(() => { throw new Error(`/admin/${p} is open to everyone`); });
    }
    // Record a genuine save request, then replay it without a session and with a role that may not publish.
    await open("products", "Napkins");
    await fill("shortDescription", "QA replay");
    const recorded = admin.waitForRequest((r) => r.method() === "POST" && !!r.headers()["next-action"]);
    await publish();
    const request = await recorded;
    const headers = { "next-action": request.headers()["next-action"], "content-type": request.headers()["content-type"], accept: "text/x-component", origin: BASE };
    const body = request.postData()!.replace("QA replay", "QA hacked");
    const stateless = await anonymous.request.post(request.url(), { headers, data: body });
    assert((await stateless.text()).includes("session has expired"), "A request without a session was not refused");
    const editor = await signIn("editor");
    const limited = await editor.request.post(request.url(), { headers, data: body });
    assert((await limited.text()).includes("does not allow"), "An editor could publish");
    const foreign = await owner.request.post(request.url(), { headers: { ...headers, origin: "https://evil.example" }, data: body, failOnStatusCode: false });
    assert(foreign.status() >= 400, `A cross-site request was accepted (${foreign.status()})`);
    assert(!(await prisma.product.count({ where: { shortDescription: "QA hacked" } })), "Data was changed by a refused request");
    const ep = await editor.newPage();
    for (const p of ["users", "enquiries", "site", "audit"]) {
      await ep.goto(`${BASE}/admin/${p}`);
      await ep.waitForURL("**/admin/dashboard**", { timeout: 5000 }).catch(() => { throw new Error(`An editor can open /admin/${p}`); });
    }
    assert((await editor.request.get(`${BASE}/api/admin/export?type=enquiries`)).status() === 403, "An editor can export enquiries");
    assert((await anonymous.request.get(`${BASE}/api/admin/export?type=newsletter`)).status() === 403, "Anyone can export subscribers");
    const upload = await anonymous.request.post(`${BASE}/api/admin/media`, { headers: { origin: BASE }, multipart: { file: await image(50, 50, "x") } });
    assert(upload.status() === 403, "Anyone can upload");
    await editor.close();
    await anonymous.close();
    return `${paths.length} routes, replayed mutations, cross-site request`;
  });
  await test(19, "Unsupported and unsafe uploads are refused", async () => {
    const send = (file: { name: string; mimeType: string; buffer: Buffer }, origin = BASE) =>
      owner.request.post(`${BASE}/api/admin/media`, { headers: { origin }, multipart: { file } }).then((r) => r.status());
    const png = (await image(60, 60, "ok")).buffer;
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="90" height="90"><script>alert(1)</script></svg>');
    const cases: [string, number, number][] = [
      ["valid PNG", await send({ name: "ok.png", mimeType: "image/png", buffer: png }), 200],
      ["SVG", await send({ name: "x.svg", mimeType: "image/svg+xml", buffer: svg }), 422],
      ["SVG renamed to PNG", await send({ name: "x.png", mimeType: "image/png", buffer: svg }), 422],
      ["HTML renamed to JPG", await send({ name: "x.jpg", mimeType: "image/jpeg", buffer: Buffer.from("<html><script>1</script></html>") }), 422],
      ["PHP extension", await send({ name: "x.php", mimeType: "image/png", buffer: png }), 422],
      ["PDF", await send({ name: "x.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") }), 422],
      ["tiny image", await send({ name: "t.png", mimeType: "image/png", buffer: (await image(4, 4, "t")).buffer }), 422],
      ["over 15 MB", await send({ name: "big.png", mimeType: "image/png", buffer: Buffer.alloc(16 * 1024 * 1024) }), 413],
      ["cross-site", await send({ name: "ok.png", mimeType: "image/png", buffer: png }, "https://evil.example"), 403],
    ];
    const wrong = cases.filter(([, got, want]) => got !== want);
    assert(!wrong.length, wrong.map(([n, g, w]) => `${n}: ${g} instead of ${w}`).join("; "));
    // An image in use cannot be deleted.
    await admin.goto(`${BASE}/admin/media?id=${desktopHero.id}`, { waitUntil: "networkidle" });
    await admin.locator("dialog a:has-text('Hero & Banners')").first().waitFor();
    assert(await admin.locator("dialog button:has-text('Delete')").isDisabled(), "An image in use can be deleted");
    return `${cases.length} files`;
  });

  await test(20, "Enquiries are saved and only visible to authorised admins", async () => {
    await visit("/contact?interest=samples&product=napkins");
    assert((await site.inputValue("#f-interest")) === "Product Samples", "The link did not preselect the interest");
    await site.click("button:has-text('Submit enquiry')");
    await site.locator(".err:not(:empty)").first().waitFor();
    await site.fill("#f-name", "QA Visitor");
    await site.fill("#f-email", `visitor-${randomBytes(3).toString("hex")}@example.test`);
    await site.fill("#f-city", "QA City");
    await site.selectOption("#f-interest", "Distributor Partnership");
    await site.fill("#f-message", "=HYPERLINK(1) please send a quote for napkins.");
    await site.click("button:has-text('Submit enquiry')");
    await site.getByText("Thank you", { exact: true }).waitFor();
    const sales = await signIn("sales");
    const page = await sales.newPage();
    await page.goto(`${BASE}/admin/enquiries?q=QA+Visitor&status=NEW`);
    await page.click("main a:has-text('QA Visitor')");
    await page.getByText("please send a quote for napkins").waitFor();
    for (const t of ["QA City", "Distributor Partnership", "Napkins"]) await page.getByText(t, { exact: true }).waitFor();
    await page.selectOption("header select", "CONTACTED");
    await page.locator("[data-toast=ok]").waitFor();
    await page.fill("#note", "QA note");
    await page.click("button:has-text('Add note')");
    await page.locator("li", { hasText: "QA note" }).waitFor();
    await page.reload();
    assert((await page.inputValue("header select")) === "CONTACTED", "The status was not stored");
    const csv = await (await sales.request.get(`${BASE}/api/admin/export?type=enquiries&status=CONTACTED`)).text();
    assert(csv.includes("QA Visitor") && csv.includes('"QA City","Distributor Partnership","Napkins"') && csv.includes(`"'=HYPERLINK`), "The CSV is incomplete or contains a live formula");
    await page.goto(`${BASE}/admin/products`);
    await page.waitForURL("**/admin/dashboard**", { timeout: 5000 }).catch(() => { throw new Error("Sales can open the product editor"); });
    await sales.close();
    return "status, note, filter and CSV export";
  });
  await test(21, "Newsletter subscriptions are validated and stored", async () => {
    const email = `News-${randomBytes(3).toString("hex")}@example.test`;
    await visit();
    const submit = async (value: string) => { await site.fill(".footer input[type=email]", value); await site.click(".footer button[aria-label=Subscribe]"); };
    await submit("not-an-address");
    await site.locator("#newsletter-msg", { hasText: "valid email" }).waitFor();
    for (let i = 0; i < 2; i++) {
      await visit();
      await submit(email);
      await site.locator("#newsletter-msg", { hasText: "Thank you" }).waitFor();
    }
    const rows = await prisma.newsletterSubscriber.findMany({ where: { email: { equals: email, mode: "insensitive" } } });
    assert(rows.length === 1 && rows[0].consentText && rows[0].consentAt, `${rows.length} entries stored`);
    await admin.goto(`${BASE}/admin/newsletter?q=${encodeURIComponent(email)}`);
    await admin.getByText(email.toLowerCase()).waitFor();
    return "duplicate stored once, consent recorded";
  });
  await test(22, "SEO details update", async () => {
    await open("seo", "About");
    await fill("seoTitle", "QA about title");
    await fill("seoDescription", "QA about description");
    await admin.check("#f-noIndex");
    const og = await pick("Social sharing image", await image(1200, 630, "qa-og"));
    await publish();
    await visit("/about");
    const meta = (n: string) => site.locator(`meta[${n}]`).first().getAttribute("content");
    assert((await site.title()).includes("QA about title"), `Title is “${await site.title()}”`);
    assert((await meta('name="description"')) === "QA about description", "Description missing");
    assert((await meta('name="robots"'))?.includes("noindex"), "noindex missing");
    assert((await meta('property="og:image"'))?.includes(og.storageKey), "Sharing image missing");
    assert(!(await (await site.request.get(`${BASE}/sitemap.xml`)).text()).includes("/about<"), "A hidden page is still in the sitemap");
    await open("products", "Napkins");
    await fill("seoTitle", "QA napkins title");
    await publish();
    await visit("/products/napkins");
    assert((await site.title()).includes("QA napkins title"), "Product SEO title missing");
  });

  const WIDTHS = [1440, 1280, 1024, 768, 430, 390, 375];
  const scroll = () => site.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 70)); }
    window.scrollTo(0, 0);
    // Carousel cards beyond the edge load lazily; request them too
    const images = [...document.images].filter((i) => i.offsetParent);
    for (const i of images) i.loading = "eager";
    await Promise.all(images.map((i) => (i.complete && i.currentSrc) || Promise.race([new Promise((r) => { i.onload = i.onerror = r; }), new Promise((r) => setTimeout(r, 20000))])));
  });
  await test(23, "The layout holds after content changes", async () => {
    await open("products", "Napkins");
    await fill("name", "Extra Long Product Name For Layout Testing Purposes");
    await publish();
    for (const w of WIDTHS) {
      await visit("/", w);
      await scroll();
      const over = await site.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert(over <= 0, `Horizontal overflow of ${over}px at ${w}px`);
      const cut = await site.evaluate(() => [...document.querySelectorAll<HTMLElement>("main h1, main h2, main h3, main p, main .btn")].filter((e) => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && !e.closest(".carousel") && (r.left < -1 || r.right > innerWidth + 1);
      }).map((e) => e.textContent?.slice(0, 40)));
      assert(!cut.length, `Text leaves the screen at ${w}px: ${cut.join(", ")}`);
      if (w === 1440 || w === 390) await site.screenshot({ path: `${OUT}/after-edits-${w}.png`, fullPage: true });
    }
    return WIDTHS.join(", ");
  });
  const PAGES = ["/", "/about", "/products", "/products/toilet-rolls", "/products/category/washroom", "/products/favorites", "/industries", "/industries/hotels-hospitality", "/our-story", "/mission-vision", "/partner-with-us", "/bulk-business-orders", "/become-a-distributor", "/blogs", "/blogs/how-to-choose-the-right-paper-hand-towels", "/faq", "/contact", "/get-a-quote", "/privacy-policy", "/sitemap"];
  await test(24, "Desktop and mobile images render", async () => {
    let n = 0;
    for (const w of [1440, 390])
      for (const path of PAGES) {
        await visit(path, w);
        await scroll();
        const images = await site.evaluate(() => [...document.images].filter((i) => i.offsetParent).map((i) => ({ src: i.currentSrc, ok: i.complete && i.naturalWidth > 0 })));
        const broken = images.filter((i) => !i.ok);
        assert(!broken.length, `${path} at ${w}px: ${broken.map((b) => b.src).join(", ")}`);
        n += images.length;
      }
    return `${n} images on ${PAGES.length} pages at 2 widths`;
  });
  await test(25, "No broken links, dead buttons or console errors", async () => {
    const seen = new Set<string>();
    const queue = ["/"];
    while (queue.length) {
      const path = queue.shift()!;
      if (seen.has(path)) continue;
      seen.add(path);
      const r = await site.request.get(BASE + path);
      assert(r.status() === 200, `${path} answers ${r.status()}`);
      const html = await r.text();
      for (const [, href] of html.matchAll(/<a\b[^>]*?href="([^"]*)"/g)) {
        assert(href && href !== "#", `Empty link on ${path}`);
        if (href.startsWith("/") && !href.startsWith("/api")) queue.push(href.replace(/&amp;/g, "&").split("#")[0] || "/");
      }
      for (const [, hash] of html.matchAll(/<a\b[^>]*?href="(?:\/)?#([^"]+)"/g)) if (path === "/") assert(html.includes(`id="${hash}"`), `#${hash} does not exist on ${path}`);
    }
    // Interactive controls
    await visit("/", 1440);
    await site.locator(".carousel").scrollIntoViewIfNeeded();
    const position = () => site.evaluate(() => [...document.querySelectorAll(".carousel *")].reduce((n, e) => n + e.scrollLeft, 0));
    const start = await position();
    await site.click(".carousel .next");
    await site.waitForTimeout(900);
    assert((await position()) !== start || site.url().endsWith("/products"), "The carousel arrow does nothing");
    await visit("/", 1440);
    await site.hover(".header nav a:has-text('Products')");
    await site.locator(".header a:visible", { hasText: "Hand Towels" }).first().waitFor();
    await visit("/", 390);
    await site.click("button[aria-label='Open menu']");
    await site.locator("nav[aria-label=Mobile] a:has-text('FAQ')").click();
    await site.waitForURL("**/faq");
    const question = site.locator("button[aria-expanded]").filter({ hasText: "Can I request samples" });
    const was = await question.getAttribute("aria-expanded");
    await question.click();
    assert((await question.getAttribute("aria-expanded")) !== was, "The FAQ does not open");
    const real = problems.filter((p) => !/404|status of 4/.test(p));
    assert(!real.length, `Console errors: ${[...new Set(real)].slice(0, 3).join(" | ")}`);
    return `${seen.size} links checked`;
  });

  await browser.close();
  await prisma.$disconnect();
  const failed = results.filter((r) => !r.ok);
  await writeFile(`${OUT}/acceptance.json`, JSON.stringify({ date: new Date().toISOString(), results }, null, 2));
  console.log(`\n${results.length - failed.length} of ${results.length} passed`);
  if (failed.length) process.exitCode = 1;
}

main().catch((e) => { console.error(e); process.exit(1); });
