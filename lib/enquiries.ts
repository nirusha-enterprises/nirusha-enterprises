import type { EnquiryStatus, Prisma } from "@prisma/client";

export const ENQUIRY_STATUSES: { value: EnquiryStatus; label: string }[] = [
  { value: "NEW", label: "New" },
  { value: "CONTACTED", label: "Contacted" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "CONVERTED", label: "Converted" },
  { value: "CLOSED", label: "Closed" },
];

const day = (v: string | undefined, endOfDay = false) => {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return undefined;
  const d = new Date(`${v}T${endOfDay ? "23:59:59.999" : "00:00:00"}`);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

/** Shared by the enquiry list and the CSV export, so an export always matches what is on screen. */
export function enquiryWhere(q: { q?: string; status?: string; from?: string; to?: string }): Prisma.ContactEnquiryWhereInput {
  const contains = q.q?.trim() ? { contains: q.q.trim(), mode: "insensitive" as const } : undefined;
  return {
    ...(ENQUIRY_STATUSES.some((s) => s.value === q.status) ? { status: q.status as EnquiryStatus } : {}),
    ...(day(q.from) || day(q.to) ? { createdAt: { gte: day(q.from), lte: day(q.to, true) } } : {}),
    ...(contains
      ? { OR: [{ name: contains }, { company: contains }, { email: contains }, { phone: contains }, { city: contains }, { interest: contains }, { productInterest: contains }, { message: contains }] }
      : {}),
  };
}
