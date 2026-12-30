import { z } from "zod";

/** "I'm interested in" on the enquiry forms. The keys are used in links: /contact?interest=bulk */
export const INTERESTS = {
  bulk: "Bulk & Business Orders",
  distributor: "Distributor Partnership",
  catalogue: "Product Catalogue",
  samples: "Product Samples",
  general: "General Enquiry",
  quote: "Request a Quote",
} as const;
export const interestLabel = (key: string | undefined): string | undefined =>
  key && Object.hasOwn(INTERESTS, key) ? INTERESTS[key as keyof typeof INTERESTS] : undefined;

export const enquirySchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(100),
  company: z.string().trim().max(150),
  email: z.email("Please enter a valid email address.").max(200),
  phone: z.string().trim().max(30).regex(/^[+()\d\s-]*$/, "Please enter a valid phone number."),
  city: z.string().trim().max(100),
  interest: z.union([z.literal(""), z.enum(Object.values(INTERESTS))], "Please choose one of the options."),
  productInterest: z.string().trim().max(150),
  message: z.string().trim().min(10, "Please tell us a little more (at least 10 characters).").max(4000),
});

export const newsletterSchema = z.object({
  email: z.email("Please enter a valid email address.").max(200).transform((v) => v.toLowerCase()),
});
