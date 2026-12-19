import { z } from "zod";
import type { Collection, Field } from "@/lib/content/collections";
import { ICON_NAMES } from "@/lib/content/icons";
import { cleanHtml, isSafeUrl } from "./sanitize";

const id = z.string().regex(/^[a-z0-9_-]{1,64}$/i);
const emptyToNull = (v: unknown) => (v === "" || v === undefined ? null : v);

function schemaFor(field: Field): z.ZodType {
  const text = (max: number) => {
    const s = z.string().trim().max(max, `Use at most ${max} characters.`);
    return field.required ? s.min(1, "This field is required.") : s;
  };
  switch (field.type) {
    case "text":
    case "textarea":
      return text(field.max ?? 1000);
    case "richtext":
      return z.string().max(100_000).transform(cleanHtml).refine((v) => !field.required || v !== "", "This field is required.");
    case "slug":
      return z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens.").max(100);
    case "email":
      return z.union([z.literal(""), z.email("Enter a valid email address.")]);
    case "url":
      return text(500).refine((v) => v === "" || isSafeUrl(v), "Start with / for a page on this site, or https:// for another site.");
    case "number":
      return z.coerce.number("Enter a number.").int("Enter a whole number.").min(field.min ?? 0).max(field.max ?? 1_000_000);
    case "boolean":
      return z.boolean();
    case "select":
      return z.enum(field.options!.map((o) => o.value) as [string, ...string[]], "Choose one of the options.");
    case "icon":
      return z.enum(ICON_NAMES, "Choose one of the icons.");
    case "image":
    case "relation":
      return z.preprocess(emptyToNull, id.nullable());
    case "gallery":
      return z.array(id).max(20).transform((v) => [...new Set(v)]);
    case "datetime":
      return z.preprocess(emptyToNull, z.iso.datetime({ offset: true, error: "Enter a valid date and time." }).nullable());
    case "list":
      return z.array(z.string().trim().max(200)).max(40).transform((v) => v.filter(Boolean));
    case "specs":
      return z
        .array(z.object({ label: z.string().trim().max(80), value: z.string().trim().max(200) }))
        .max(60)
        .transform((v) => v.filter((s) => s.label && s.value));
  }
}

const cache = new Map<string, z.ZodObject>();

export function contentSchema(collection: Collection) {
  let schema = cache.get(collection.key);
  if (!schema) {
    schema = z.object(Object.fromEntries(collection.fields.map((f) => [f.name, schemaFor(f)])));
    cache.set(collection.key, schema);
  }
  return schema;
}

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) out[String(issue.path[0] ?? "_")] ??= issue.message;
  return out;
}
