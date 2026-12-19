import { Prisma, type PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/db";
import { defaultsFor, type Collection } from "./collections";

/** Generic access to the publishable tables. Field lists always come from the collection definition. */

export type RecordMeta = {
  id: string;
  published: Prisma.JsonValue;
  publishedAt: Date | null;
  dirty: boolean;
  archivedAt?: Date | null;
  updatedBy: string;
  updatedAt: Date;
};
export type ContentRow = RecordMeta & Record<string, unknown>;

type Delegate = {
  findMany(args?: object): Promise<ContentRow[]>;
  findUnique(args: object): Promise<ContentRow | null>;
  create(args: object): Promise<ContentRow>;
  update(args: object): Promise<ContentRow>;
  delete(args: object): Promise<ContentRow>;
  count(args?: object): Promise<number>;
};

export function table(collection: Collection, client: PrismaClient | Prisma.TransactionClient = prisma): Delegate {
  return (client as unknown as Record<string, Delegate>)[collection.model];
}

const galleries = (c: Collection) => c.fields.filter((f) => f.type === "gallery");

export function includeFor(c: Collection) {
  const fields = galleries(c);
  if (!fields.length) return undefined;
  return Object.fromEntries(fields.map((f) => [f.name, { orderBy: { sortOrder: "asc" as const } }]));
}

/** Database row -> plain JSON containing exactly the collection's fields. */
export function rowToData(c: Collection, row: ContentRow): Record<string, unknown> {
  return Object.fromEntries(
    c.fields.map((f) => {
      const value = row[f.name];
      if (f.type === "gallery") return [f.name, ((value as { mediaId: string }[]) ?? []).map((i) => i.mediaId)];
      if (value instanceof Date) return [f.name, value.toISOString()];
      return [f.name, value];
    }),
  );
}

/** Validated data -> Prisma write input. */
export function dataToWrite(c: Collection, data: Record<string, unknown>, mode: "create" | "update") {
  const out: Record<string, unknown> = {};
  for (const f of c.fields) {
    const value = data[f.name];
    if (f.type === "gallery") {
      const create = (value as string[]).map((mediaId, sortOrder) => ({ mediaId, sortOrder }));
      out[f.name] = mode === "create" ? { create } : { deleteMany: {}, create };
    } else if (f.type === "datetime") out[f.name] = value ? new Date(value as string) : null;
    else out[f.name] = value;
  }
  return out;
}

/** Snapshot -> data, tolerant of fields that were added to the collection after it was published. */
export function snapshotToData(c: Collection, snapshot: Prisma.JsonValue): Record<string, unknown> {
  return { ...defaultsFor(c), ...(snapshot as Record<string, unknown>) };
}

/** All content records that use a media asset, in drafts or on the live site. */
export async function findMediaUsage(mediaId: string): Promise<{ label: string; title: string; href: string }[]> {
  const { COLLECTIONS } = await import("./collections");
  const uses: { label: string; title: string; href: string }[] = [];
  for (const c of Object.values(COLLECTIONS)) {
    const names = c.fields.filter((f) => f.type === "image" || f.type === "gallery").map((f) => f.name);
    if (!names.length) continue;
    for (const row of await table(c).findMany({ include: includeFor(c) })) {
      const copies = [rowToData(c, row), ...(row.published ? [snapshotToData(c, row.published)] : [])];
      if (copies.some((d) => names.some((n) => (Array.isArray(d[n]) ? (d[n] as string[]).includes(mediaId) : d[n] === mediaId))))
        uses.push({
          label: c.label,
          title: String(row[c.titleField] || c.label),
          href: c.singleton ? `/admin/${c.key}` : `/admin/${c.key}/${row.id}`,
        });
    }
  }
  const parents = await prisma.mediaAsset.findMany({ where: { mobileVariantId: mediaId } });
  for (const p of parents) uses.push({ label: "Media Library", title: `Mobile version of “${p.title}”`, href: `/admin/media?id=${p.id}` });
  return uses;
}
