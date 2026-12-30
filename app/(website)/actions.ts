"use server";

import { randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { allow, clientIp } from "@/lib/auth/rate-limit";
import { getFooter } from "@/lib/content/public";
import { fieldErrors } from "@/lib/validation/content";
import { enquirySchema, newsletterSchema } from "@/lib/validation/forms";

export type FormState = { ok?: boolean; error?: string; errors?: Record<string, string>; values?: Record<string, string> };

const TOO_MANY = "Too many requests. Please try again in a little while.";
const FAILED = "Something went wrong on our side. Please try again.";

const read = (form: FormData, names: string[]) =>
  Object.fromEntries(names.map((n) => [n, typeof form.get(n) === "string" ? (form.get(n) as string) : ""]));

/** Per-sender limits, plus a site-wide ceiling that also works when the sender's address is unknown. */
async function withinLimits(name: string, email: string) {
  const ip = await clientIp();
  if (ip && !(await allow(`${name}-ip`, ip, 10, 3600))) return false;
  if (!(await allow(`${name}-email`, email.toLowerCase(), 5, 3600))) return false;
  return allow(`${name}-all`, "site", 300, 3600);
}

export async function sendEnquiry(_: FormState, form: FormData): Promise<FormState> {
  const values = read(form, ["name", "company", "email", "phone", "city", "interest", "productInterest", "message"]);
  const parsed = enquirySchema.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };
  // Honeypot: people never see this field. Answer as if it worked so bots learn nothing.
  if (form.get("website")) return { ok: true };
  try {
    if (!(await withinLimits("enquiry", parsed.data.email))) return { error: TOO_MANY, values };
    await prisma.contactEnquiry.create({ data: parsed.data });
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { error: FAILED, values };
  }
}

export async function subscribe(_: FormState, form: FormData): Promise<FormState> {
  const values = read(form, ["email"]);
  const parsed = newsletterSchema.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };
  if (form.get("website")) return { ok: true };
  const { email } = parsed.data;
  try {
    if (!(await withinLimits("newsletter", email))) return { error: TOO_MANY, values };
    const consent = { consentText: (await getFooter())?.newsletterConsent ?? "", consentAt: new Date() };
    const existing = await prisma.newsletterSubscriber.findUnique({ where: { email } });
    if (existing?.unsubscribedAt) {
      await prisma.newsletterSubscriber.update({ where: { email }, data: { ...consent, unsubscribedAt: null } });
    } else if (!existing) {
      await prisma.newsletterSubscriber
        .create({ data: { email, ...consent, unsubscribeToken: randomBytes(24).toString("base64url") } })
        .catch((e) => {
          if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
        });
    }
    // Same answer for a repeated address, so the form cannot be used to check who is subscribed.
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { error: FAILED, values };
  }
}

export async function unsubscribe(form: FormData) {
  const token = String(form.get("token") ?? "");
  if (token) await prisma.newsletterSubscriber.updateMany({ where: { unsubscribeToken: token, unsubscribedAt: null }, data: { unsubscribedAt: new Date() } });
  const { redirect } = await import("next/navigation");
  redirect("/unsubscribe?done=1");
}
