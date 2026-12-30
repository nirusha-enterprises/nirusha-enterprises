/**
 * Puts the texts of the website content PDF into an existing database (see data/seed/website-content.ts).
 *   npm run content:website
 */
import "dotenv/config";
import { prisma } from "../lib/db";
import { applyWebsiteContent } from "../data/seed/website-content";

applyWebsiteContent({ force: process.argv.includes("--force") }).finally(() => prisma.$disconnect());
