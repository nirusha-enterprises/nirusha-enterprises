import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";

/** Keyed hash so neither IP addresses nor emails are stored in clear in the rate-limit table. */
function hashKey(value: string) {
  return createHmac("sha256", process.env.APP_SECRET || "development").update(value).digest("hex");
}

/**
 * The caller's address, or null when it cannot be trusted. X-Forwarded-For is client-controlled
 * unless a known number of proxies append to it, so it is ignored unless TRUSTED_PROXY_COUNT is set.
 */
export async function clientIp(): Promise<string | null> {
  const hops = Number(process.env.TRUSTED_PROXY_COUNT ?? 0);
  if (!hops) return null;
  const chain = ((await headers()).get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return chain[chain.length - hops] ?? null;
}

/** Fixed-window limiter shared by all server instances. Returns false when the limit is exceeded. */
export async function allow(name: string, id: string, limit: number, windowSeconds: number): Promise<boolean> {
  const key = hashKey(`${name}:${id}`);
  const resetAt = new Date(Date.now() + windowSeconds * 1000);
  const now = new Date();
  const rows = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt") VALUES (${key}, 1, ${resetAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."resetAt" < ${now} THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" < ${now} THEN EXCLUDED."resetAt" ELSE "RateLimit"."resetAt" END
    RETURNING "count"`;
  if (Math.random() < 0.02) await prisma.rateLimit.deleteMany({ where: { resetAt: { lt: now } } });
  return rows[0].count <= limit;
}
