import { z } from "zod";

export const enquirySchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(100),
  company: z.string().trim().max(150),
  email: z.email("Please enter a valid email address.").max(200),
  phone: z.string().trim().max(30).regex(/^[+()\d\s-]*$/, "Please enter a valid phone number."),
  productInterest: z.string().trim().max(150),
  quantity: z.string().trim().max(100),
  message: z.string().trim().min(10, "Please tell us a little more (at least 10 characters).").max(4000),
});

export const newsletterSchema = z.object({
  email: z.email("Please enter a valid email address.").max(200).transform((v) => v.toLowerCase()),
});
