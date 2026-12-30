import type { EnquiryStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { authorize, ForbiddenError } from "@/lib/auth/session";
import { enquiryWhere } from "@/lib/enquiries";

/** Quotes every value and defuses spreadsheet formulas, since the data is typed in by the public. */
function cell(value: unknown) {
  let text = value instanceof Date ? value.toISOString() : String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}
const csv = (head: string[], rows: unknown[][]) => "﻿" + [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");

export async function GET(request: Request) {
  const query = Object.fromEntries(new URL(request.url).searchParams);
  try {
    let body: string;
    if (query.type === "enquiries") {
      const user = await authorize("enquiries.manage");
      const rows = await prisma.contactEnquiry.findMany({ where: enquiryWhere(query), orderBy: { createdAt: "desc" } });
      body = csv(
        ["Received", "Status", "Name", "Company", "Email", "Phone", "City", "Interested in", "Product", "Quantity", "Message"],
        rows.map((r) => [r.createdAt, r.status satisfies EnquiryStatus, r.name, r.company, r.email, r.phone, r.city, r.interest, r.productInterest, r.quantity, r.message]),
      );
      await audit(user, "enquiries.export", "", `${rows.length} rows`);
    } else if (query.type === "newsletter") {
      const user = await authorize("newsletter.manage");
      const where: Prisma.NewsletterSubscriberWhereInput = query.q ? { email: { contains: query.q, mode: "insensitive" } } : {};
      const rows = await prisma.newsletterSubscriber.findMany({ where, orderBy: { createdAt: "desc" } });
      body = csv(
        ["Email", "Subscribed", "Consent given", "Consent wording", "Unsubscribed"],
        rows.map((r) => [r.email, r.createdAt, r.consentAt, r.consentText, r.unsubscribedAt]),
      );
      await audit(user, "newsletter.export", "", `${rows.length} rows`);
    } else return new Response("Not found", { status: 404 });
    return new Response(body, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${query.type}-${new Date().toISOString().slice(0, 10)}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    if (e instanceof ForbiddenError) return new Response(e.message, { status: 403 });
    throw e;
  }
}
