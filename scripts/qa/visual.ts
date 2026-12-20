/**
 * Visual QA: renders the homepage at every target width, checks for horizontal overflow and broken
 * images, and writes side-by-side comparisons with the references to qa-output/
 * (desktop: docs/reference-v2.png at 1024px; phone: the right-hand part of docs/reference.jpg at 390px).
 *   npm run test:visual            (needs the site running; set BASE_URL to test another host)
 */
import { mkdir } from "node:fs/promises";
import { chromium, type Page } from "playwright-core";
import sharp from "sharp";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const OUT = "qa-output";
const WIDTHS = [1440, 1280, 1024, 768, 430, 390, 375];
const PATHS = (process.env.PATHS || "/").split(",");
/** Where each composition sits inside the reference image. */
const REFERENCE = {
  desktop: { file: "docs/reference-v2.png", left: 0, top: 0, width: 1024, height: 1536 },
  mobile: { file: "docs/reference.jpg", left: 1157, top: 40, width: 358, height: 963 },
};

async function settle(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    for (let y = 0; y < document.body.scrollHeight; y += 200) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(2000);
}

async function compare(shot: string, part: keyof typeof REFERENCE, width: number) {
  const { file, ...area } = REFERENCE[part];
  const reference = await sharp(file).extract(area).resize({ width }).toBuffer({ resolveWithObject: true });
  const ours = await sharp(shot).metadata();
  const height = Math.max(reference.info.height, ours.height!);
  await sharp({ create: { width: width * 2 + 20, height, channels: 3, background: "#7a3fb0" } })
    .composite([{ input: reference.data, left: 0, top: 0 }, { input: shot, left: width + 20, top: 0 }])
    .png()
    .toFile(`${OUT}/compare-${part}-${width}.png`);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome", args: ["--font-render-hinting=none", "--disable-lcd-text"] });
  let failed = false;
  for (const path of PATHS)
    for (const width of WIDTHS) {
      const page = await browser.newPage({ viewport: { width, height: width < 768 ? 844 : 900 } });
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(BASE + path, { waitUntil: "load" });
      await settle(page);
      const report = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        broken: [...document.images].filter((i) => i.offsetParent && i.complete && !i.naturalWidth).map((i) => i.currentSrc),
        tiny: [...document.querySelectorAll("main *, footer *")].filter(
          (e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && parseFloat(getComputedStyle(e).fontSize) < 9.5,
        ).length,
      }));
      const name = path === "/" ? "home" : path.slice(1).replace(/\W+/g, "-");
      const file = `${OUT}/${name}-${width}.png`;
      await page.screenshot({ path: file, fullPage: true });
      if (path === "/" && width === 1024) await compare(file, "desktop", width);
      if (path === "/" && width === 390) await compare(file, "mobile", width);
      const ok = report.overflow <= 0 && !report.broken.length && !errors.length;
      failed ||= !ok;
      console.log(`${ok ? "PASS" : "FAIL"} ${path} @${width}`, JSON.stringify({ ...report, errors }));
      await page.close();
    }
  await browser.close();
  if (failed) process.exitCode = 1;
}

main();
