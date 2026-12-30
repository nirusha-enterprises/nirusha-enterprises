import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import type { CurrentUser } from "@/lib/auth/session";
import { contentSchema, fieldErrors } from "@/lib/validation/content";
import { COLLECTIONS, type Collection } from "./collections";
import { dataToWrite, includeFor, rowToData, snapshotToData, table, type ContentRow } from "./records";

/** Problem the administrator can fix. The message is shown as is. */
export class ContentError extends Error {
  constructor(message: string, public fields?: Record<string, string>) {
    super(message);
  }
}

const RESERVED_PAGES = ["sitemap", "unsubscribe", "admin", "api", "media"];

const title = (c: Collection, row: ContentRow) => `${c.label}: ${String(row[c.titleField] || c.singular).slice(0, 80)}`;

async function getRow(c: Collection, id: string): Promise<ContentRow> {
  const row = await table(c).findUnique({ where: { id }, include: includeFor(c) });
  if (!row) throw new ContentError("This entry no longer exists.");
  return row;
}

async function addRevision(c: Collection, row: ContentRow, action: string, user: CurrentUser) {
  await prisma.contentRevision.create({
    data: { collection: c.key, recordId: row.id, action, data: rowToData(c, row) as Prisma.InputJsonValue, userName: user.name },
  });
}

function explain(error: unknown, c: Collection): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") throw new ContentError("This address is already used.", { [c.slugField ?? "_"]: "Already used by another entry (archived ones included)." });
    if (error.code === "P2003") throw new ContentError("A selected image or related entry no longer exists, or this entry is still in use elsewhere.");
    if (error.code === "P2025") throw new ContentError("This entry no longer exists.");
  }
  throw error;
}

async function checkNavigation(id: string | null, data: Record<string, unknown>) {
  if (data.location !== "HEADER") data.parentId = null;
  if (!data.parentId) return;
  const parent = await prisma.navigationItem.findUnique({ where: { id: data.parentId as string } });
  const hasChildren = id ? await prisma.navigationItem.count({ where: { parentId: id } }) : 0;
  if (!parent || parent.id === id || parent.parentId || parent.location !== "HEADER" || hasChildren)
    throw new ContentError("Check the dropdown setting.", { parentId: "Choose a top-level header link. A link that has a dropdown itself cannot be nested." });
}

/** Creates or updates the working copy. The live site is not affected. */
export async function saveDraft(c: Collection, id: string | null, input: unknown, user: CurrentUser, expected?: string): Promise<string> {
  const parsed = contentSchema(c).safeParse(input);
  if (!parsed.success) throw new ContentError("Please check the highlighted fields.", fieldErrors(parsed.error));
  const data = parsed.data as Record<string, unknown>;
  if (c.key === "navigation") await checkNavigation(id, data);

  if (!id) {
    if (c.fixed || c.singleton) throw new ContentError("New entries cannot be added here.");
    if (c.key === "pages" && RESERVED_PAGES.includes(data.key as string)) throw new ContentError("Choose another address.", { key: "This address is reserved." });
    if (!data.sortOrder) {
      // No position chosen: add to the end of the list
      const [last] = await table(c).findMany({ orderBy: { sortOrder: "desc" }, take: 1 });
      data.sortOrder = (Number(last?.sortOrder) || 0) + 1;
    }
    const row = await table(c).create({ data: { ...dataToWrite(c, data, "create"), updatedBy: user.name }, include: includeFor(c) }).catch((e) => explain(e, c));
    if (c.key === "pages") await prisma.sEOSettings.create({ data: { name: String(data.title), pageKey: String(data.key), sortOrder: 100 } }).catch(() => null);
    await addRevision(c, row, "create", user);
    await audit(user, "content.create", title(c, row));
    return row.id;
  }

  const current = await getRow(c, id);
  if (current.archivedAt) throw new ContentError("Restore this entry from the archive before editing it.");
  if (expected && current.updatedAt.toISOString() !== expected)
    throw new ContentError(`Someone else (${current.updatedBy || "another administrator"}) saved this entry in the meantime. Reload the page to see their version.`);
  for (const f of c.fields) if (f.locked) data[f.name] = current[f.name];
  const row = await table(c)
    .update({ where: { id }, data: { ...dataToWrite(c, data, "update"), dirty: true, updatedBy: user.name }, include: includeFor(c) })
    .catch((e) => explain(e, c));
  await addRevision(c, row, "save", user);
  await audit(user, "content.save", title(c, row));
  return id;
}

/** Copies the working copy to the live site. */
export async function publish(c: Collection, id: string, user: CurrentUser) {
  const row = await getRow(c, id);
  if (row.archivedAt) throw new ContentError("Archived entries cannot be published.");
  const data = rowToData(c, row);
  if (c.slugField && c.slugField !== "key") {
    const others = await table(c).findMany({ where: { id: { not: id }, published: { not: Prisma.DbNull } } });
    if (others.some((o) => snapshotToData(c, o.published)[c.slugField!] === data[c.slugField!]))
      throw new ContentError("Another live entry still uses this address. Publish or unpublish that one first.", { [c.slugField]: "Still in use on the live site." });
  }
  await table(c).update({ where: { id }, data: { published: data as Prisma.InputJsonValue, publishedAt: new Date(), dirty: false } });
  await addRevision(c, row, "publish", user);
  await audit(user, "content.publish", title(c, row));
}

export async function unpublish(c: Collection, id: string, user: CurrentUser) {
  if (c.singleton || c.fixed) throw new ContentError("This entry is part of the site structure. Switch it off instead of unpublishing it.");
  const row = await getRow(c, id);
  if (c.systemKeys?.includes(String(row[c.slugField ?? ""]))) throw new ContentError("This page is part of the site structure and cannot be unpublished.");
  await table(c).update({ where: { id }, data: { published: Prisma.DbNull, publishedAt: null, dirty: true } });
  await audit(user, "content.unpublish", title(c, row));
}

async function overwrite(c: Collection, id: string, data: Record<string, unknown>, dirty: boolean, user: CurrentUser) {
  return table(c)
    .update({ where: { id }, data: { ...dataToWrite(c, data, "update"), dirty, updatedBy: user.name }, include: includeFor(c) })
    .catch((e) => explain(e, c));
}

/** Throws the draft away and returns to what visitors see. */
export async function discardDraft(c: Collection, id: string, user: CurrentUser) {
  const row = await getRow(c, id);
  if (!row.published) throw new ContentError("This entry has never been published, so there is nothing to go back to.");
  const restored = await overwrite(c, id, snapshotToData(c, row.published), false, user);
  await addRevision(c, restored, "discard", user);
  await audit(user, "content.discard", title(c, row));
}

/** Loads an older version into the draft. It goes live only when published. */
export async function restoreRevision(c: Collection, id: string, revisionId: string, user: CurrentUser) {
  const revision = await prisma.contentRevision.findFirst({ where: { id: revisionId, collection: c.key, recordId: id } });
  if (!revision) throw new ContentError("This version no longer exists.");
  const parsed = contentSchema(c).safeParse(snapshotToData(c, revision.data));
  if (!parsed.success) throw new ContentError("This version does not match the current fields and cannot be restored.");
  const row = await overwrite(c, id, parsed.data as Record<string, unknown>, true, user);
  await addRevision(c, row, "restore", user);
  await audit(user, "content.restore", title(c, row));
}

export async function duplicate(c: Collection, id: string, user: CurrentUser): Promise<string> {
  if (c.fixed || c.singleton) throw new ContentError("This entry cannot be duplicated.");
  const data = rowToData(c, await getRow(c, id));
  data[c.titleField] = `${data[c.titleField]} (copy)`.slice(0, 120);
  if (c.slugField) {
    const base = String(data[c.slugField]).replace(/-copy(-\d+)?$/, "");
    for (let n = 1; ; n++) {
      const slug = `${base}-copy${n > 1 ? `-${n}` : ""}`;
      if (!(await table(c).count({ where: { [c.slugField]: slug } }))) {
        data[c.slugField] = slug;
        break;
      }
    }
  }
  return saveDraft(c, null, data, user);
}

function assertRemovable(c: Collection, row: ContentRow) {
  if (c.fixed || c.singleton || c.systemKeys?.includes(String(row[c.slugField ?? ""])))
    throw new ContentError("This entry is part of the site structure and cannot be removed.");
}

/** Takes an entry off the site but keeps it, with its history, for later. */
export async function archive(c: Collection, id: string, user: CurrentUser) {
  const row = await getRow(c, id);
  assertRemovable(c, row);
  await table(c).update({ where: { id }, data: { archivedAt: new Date(), published: Prisma.DbNull, publishedAt: null, dirty: true } });
  await audit(user, "content.archive", title(c, row));
}

export async function unarchive(c: Collection, id: string, user: CurrentUser) {
  const row = await getRow(c, id);
  await table(c).update({ where: { id }, data: { archivedAt: null } });
  await audit(user, "content.unarchive", title(c, row));
}

export async function remove(c: Collection, id: string, user: CurrentUser) {
  const row = await getRow(c, id);
  assertRemovable(c, row);
  if (!row.archivedAt) throw new ContentError("Archive the entry first. Only archived entries can be deleted for good.");
  await table(c).delete({ where: { id } }).catch((e) => explain(e, c));
  await prisma.contentRevision.deleteMany({ where: { collection: c.key, recordId: id } });
  if (c.key === "pages") await prisma.sEOSettings.deleteMany({ where: { pageKey: String(row.key) } });
  await audit(user, "content.delete", title(c, row));
}

/** Moves an entry one place within its group (placement, menu, dropdown) and renumbers the group. */
export async function move(c: Collection, id: string, direction: -1 | 1, user: CurrentUser) {
  const row = await getRow(c, id);
  const group = c.key === "banners" ? { placement: row.placement } : c.key === "navigation" ? { location: row.location, parentId: row.parentId } : c.key === "steps" ? { group: row.group } : {};
  const rows = await table(c).findMany({ where: { archivedAt: null, ...group }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  const from = rows.findIndex((r) => r.id === id);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= rows.length) return;
  [rows[from], rows[to]] = [rows[to], rows[from]];
  await prisma.$transaction(async (tx) => {
    for (const [i, r] of rows.entries())
      if (r.sortOrder !== i + 1) await table(c, tx).update({ where: { id: r.id }, data: { sortOrder: i + 1, dirty: true, updatedBy: user.name } });
  });
  await audit(user, "content.reorder", title(c, row));
}

/** Publishes pending changes of entries that are already live. New drafts are left alone: they need a deliberate publish. */
export async function publishPending(c: Collection, user: CurrentUser): Promise<number> {
  const rows = await table(c).findMany({ where: { dirty: true, published: { not: Prisma.DbNull } } });
  for (const r of rows) await publish(c, r.id, user);
  return rows.length;
}

export async function pendingByCollection() {
  const out: { collection: Collection; live: number; drafts: number }[] = [];
  for (const c of Object.values(COLLECTIONS)) {
    const active = c.singleton ? {} : { archivedAt: null };
    const [live, drafts] = await Promise.all([
      table(c).count({ where: { ...active, dirty: true, published: { not: Prisma.DbNull } } }),
      table(c).count({ where: { ...active, published: { equals: Prisma.DbNull } } }),
    ]);
    if (live || drafts) out.push({ collection: c, live, drafts });
  }
  return out;
}
