/**
 * Brings an existing database up to the current homepage design (see data/seed/redesign.ts).
 *   npm run content:redesign
 */
import "dotenv/config";
import { prisma } from "../lib/db";
import { applyRedesign } from "../data/seed/redesign";

applyRedesign().finally(() => prisma.$disconnect());
