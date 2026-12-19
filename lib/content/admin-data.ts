import "server-only";
import { prisma } from "@/lib/db";
import type { CurrentUser } from "@/lib/auth/session";
import type { ListRow } from "@/components/admin/collection-list";
import type { Status } from "@/components/admin/parts";
import type { RecordFormProps } from "@/components/admin/record-form";
import { COLLECTIONS, defaultsFor, type Collection } from "./collections";
import { includeFor, rowToData, table, type ContentRow } from "./records";

export const statusOf = (row: ContentRow): Status => (row.archivedAt ? "archived" : !row.published ? "draft" : row.dirty ? "changed" : "live");

const removable = (c: Collection, row: ContentRow) => !c.fixed && !c.singleton && !c.systemKeys?.includes(String(row[c.slugField ?? ""]));

function flagOf(c: Collection, row: ContentRow): string | undefined {
  if (c.key === "sections" && !row.enabled) return "Switched off";
  if (c.key === "navigation" && !row.enabled) return "Disabled";
  if (c.key === "products" && row.featured) return "Favourite";
  if (c.key !== "banners") return undefined;
  const now = new Date();
  if (!row.active) return "Inactive";
  if (row.endAt && (row.endAt as Date) < now) return "Expired";
  if (row.startAt && (row.startAt as Date) > now) return "Scheduled";
}

export async function listRows(c: Collection) {
  const rows = await table(c).findMany({
    // The homepage has no text page of its own: it is made of sections and banners.
    where: c.key === "pages" ? { key: { not: "home" } } : {},
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  const filterField = c.fields.find((f) => f.name === c.filterField);
  const filters = !filterField
    ? []
    : filterField.type === "relation"
      ? (await table(COLLECTIONS[filterField.relation!]).findMany({ where: { archivedAt: null }, orderBy: { sortOrder: "asc" } })).map((r) => ({ value: r.id, label: String(r.name) }))
      : filterField.options!;

  const imageIds = c.imageField ? rows.map((r) => r[c.imageField!] as string | null).filter((v): v is string => !!v) : [];
  const images = new Map((await prisma.mediaAsset.findMany({ where: { id: { in: imageIds } }, select: { id: true, storageKey: true } })).map((m) => [m.id, m.storageKey]));

  // Placements and menus are ordered separately, and dropdown links follow their parent.
  let ordered = rows;
  if (filterField?.type === "select") {
    const rank = (r: ContentRow) => filterField.options!.findIndex((o) => o.value === r[filterField.name]);
    ordered = rows.toSorted((a, b) => rank(a) - rank(b));
  }
  if (c.key === "navigation") {
    const parents = new Set(ordered.map((r) => r.id));
    const top = ordered.filter((r) => !r.parentId || !parents.has(r.parentId as string));
    ordered = top.flatMap((r) => [r, ...ordered.filter((x) => x.parentId === r.id)]);
  }

  return {
    filters,
    rows: ordered.map((r): ListRow => {
      const group = filterField ? String(r[filterField.name] ?? "") : "";
      const key = c.imageField ? images.get(r[c.imageField] as string) : null;
      const subtitle = c.subtitleField === c.filterField ? "" : String(r[c.subtitleField ?? ""] ?? "").replace(/\s+/g, " ");
      return {
        id: r.id,
        title: String(r[c.titleField] || "Untitled").replace(/\s+/g, " "),
        subtitle: c.subtitleField === "icon" ? "" : c.slugField && c.subtitleField === c.slugField ? `/${subtitle}` : subtitle,
        icon: c.subtitleField === "icon" ? String(r.icon) : undefined,
        thumb: key ? `/_next/image?url=${encodeURIComponent(`/media/${key}`)}&w=256&q=75` : null,
        group,
        groupLabel: filters.find((f) => f.value === group)?.label ?? "",
        parent: (r.parentId as string | null) ?? null,
        status: statusOf(r),
        flag: flagOf(c, r),
        removable: removable(c, r),
        updatedAt: r.updatedAt.toISOString(),
        updatedBy: r.updatedBy,
      };
    }),
  };
}

/** Everything the editor needs. `id` null means a new entry. Returns null when the entry does not exist. */
export async function formData(c: Collection, id: string | null, user: CurrentUser): Promise<RecordFormProps | null> {
  const row = id ? await table(c).findUnique({ where: { id }, include: includeFor(c) }) : null;
  if (id && !row) return null;
  const initial = row ? rowToData(c, row) : defaultsFor(c);

  const mediaIds = c.fields.filter((f) => f.type === "image" || f.type === "gallery").flatMap((f) => initial[f.name] as string | string[] | null).filter((v): v is string => !!v);
  const relations: RecordFormProps["relations"] = {};
  for (const f of c.fields.filter((x) => x.type === "relation")) {
    const target = COLLECTIONS[f.relation!];
    const where = target.key === "navigation" ? { archivedAt: null, parentId: null, location: "HEADER", ...(id ? { id: { not: id } } : {}) } : { archivedAt: null };
    relations[f.name] = (await table(target).findMany({ where, orderBy: { sortOrder: "asc" } })).map((r) => ({ value: r.id, label: String(r[target.titleField]) }));
  }
  const [media, revisions] = await Promise.all([
    prisma.mediaAsset.findMany({ where: { id: { in: mediaIds } } }),
    id ? prisma.contentRevision.findMany({ where: { collection: c.key, recordId: id }, orderBy: { createdAt: "desc" }, take: 40, select: { id: true, action: true, userName: true, createdAt: true } }) : [],
  ]);
  return {
    collectionKey: c.key,
    id,
    initial,
    status: row ? statusOf(row) : null,
    removable: !!row && removable(c, row),
    updatedAt: row?.updatedAt.toISOString(),
    updatedBy: row?.updatedBy,
    publishedAt: row?.publishedAt?.toISOString() ?? null,
    media,
    relations,
    revisions: revisions.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
    canPublish: user.permissions.includes("content.publish"),
    canUpload: user.permissions.includes("media.manage"),
    canPreview: user.permissions.includes("content.edit"),
  };
}
