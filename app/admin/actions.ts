"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { hashPassword, passwordProblem, verifyPassword } from "@/lib/auth/password";
import { allow, clientIp } from "@/lib/auth/rate-limit";
import { authorize, createSession, destroySession, ForbiddenError, getCurrentUser, type CurrentUser } from "@/lib/auth/session";
import { COLLECTIONS, getCollection, type Collection } from "@/lib/content/collections";
import * as content from "@/lib/content/mutations";
import { findMediaUsage } from "@/lib/content/records";
import { ENQUIRY_STATUSES } from "@/lib/enquiries";
import type { Permission } from "@/lib/permissions";
import { storage } from "@/lib/storage";
import { processImage, UploadError } from "@/lib/storage/images";

export type ActionResult<T = undefined> = { ok: boolean; message?: string; errors?: Record<string, string>; data?: T };

/** Every mutation goes through here: permission check first, then readable errors instead of stack traces. */
async function run<T>(permission: Permission | Permission[], work: (user: CurrentUser) => Promise<{ message?: string; data?: T } | void>): Promise<ActionResult<T>> {
  try {
    let user!: CurrentUser;
    for (const p of [permission].flat()) user = await authorize(p);
    return { ok: true, ...(await work(user)) };
  } catch (e) {
    if (e instanceof content.ContentError) return { ok: false, message: e.message, errors: e.fields };
    if (e instanceof ForbiddenError || e instanceof UploadError) return { ok: false, message: e.message };
    console.error(e);
    return { ok: false, message: "Something went wrong. Please try again." };
  }
}

const refreshSite = () => revalidatePath("/", "layout");
const id = z.string().min(1).max(64);

function collectionOf(key: string): Collection {
  const c = getCollection(key);
  if (!c) throw new content.ContentError("Unknown content type.");
  return c;
}
const editPermission = (key: string): Permission => getCollection(key)?.permission ?? "content.edit";

// --- Sign in ---------------------------------------------------------------

const DUMMY_HASH = "scrypt$32768$8$3$AAAAAAAAAAAAAAAAAAAAAA==$" + Buffer.alloc(64).toString("base64");

export async function login(_: { error?: string }, form: FormData): Promise<{ error?: string }> {
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(form.get("password") ?? "").slice(0, 200);
  const ip = await clientIp();
  const within = (await allow("login-email", email, 8, 900)) && (!ip || (await allow("login-ip", ip, 30, 900)));
  if (!within) return { error: "Too many attempts. Please wait 15 minutes and try again." };

  const user = await prisma.adminUser.findUnique({ where: { email } });
  // Always run the hash so response time does not reveal which emails exist.
  const valid = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !user.active || !valid) {
    await audit(null, "login.failed", email);
    return { error: "Email or password is incorrect." };
  }
  await createSession(user.id);
  await audit(user, "login");
  redirect("/admin/dashboard");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}

// --- Content ---------------------------------------------------------------

export async function saveContent(key: string, recordId: string | null, data: unknown, intent: "draft" | "publish", expected?: string) {
  return run<{ id: string }>(intent === "publish" ? [editPermission(key), "content.publish"] : editPermission(key), async (user) => {
    const c = collectionOf(key);
    const saved = await content.saveDraft(c, recordId && id.parse(recordId), data, user, expected);
    if (intent === "publish") {
      await content.publish(c, saved, user);
      refreshSite();
    }
    return { message: intent === "publish" ? "Published. The website is up to date." : "Draft saved. The live website has not changed.", data: { id: saved } };
  });
}

type ContentAction = "publish" | "unpublish" | "discard" | "archive" | "unarchive" | "delete" | "duplicate" | "up" | "down" | "publishPending";
const PUBLISHING: ContentAction[] = ["publish", "unpublish", "archive", "delete", "publishPending"];

export async function contentAction(key: string, recordId: string, action: ContentAction) {
  return run<{ id: string }>(PUBLISHING.includes(action) ? [editPermission(key), "content.publish"] : editPermission(key), async (user) => {
    const c = collectionOf(key);
    let message = "";
    let data: { id: string } | undefined;
    switch (action) {
      case "publish": await content.publish(c, recordId, user); message = "Published."; break;
      case "unpublish": await content.unpublish(c, recordId, user); message = "Taken off the website. The content is kept as a draft."; break;
      case "discard": await content.discardDraft(c, recordId, user); message = "Draft discarded."; break;
      case "archive": await content.archive(c, recordId, user); message = "Moved to the archive."; break;
      case "unarchive": await content.unarchive(c, recordId, user); message = "Restored as a draft."; break;
      case "delete": await content.remove(c, recordId, user); message = "Deleted."; break;
      case "duplicate": data = { id: await content.duplicate(c, recordId, user) }; message = "Copy created as a draft."; break;
      case "up": await content.move(c, recordId, -1, user); message = "New order saved as a draft."; break;
      case "down": await content.move(c, recordId, 1, user); message = "New order saved as a draft."; break;
      case "publishPending": message = `${await content.publishPending(c, user)} change(s) published.`; break;
      default: throw new content.ContentError("Unknown action.");
    }
    if (PUBLISHING.includes(action)) refreshSite();
    else revalidatePath(`/admin/${key}`);
    return { message, data };
  });
}

export async function publishEverything() {
  return run("content.publish", async (user) => {
    let total = 0;
    for (const c of Object.values(COLLECTIONS)) if (user.permissions.includes(c.permission)) total += await content.publishPending(c, user);
    refreshSite();
    return { message: `${total} change(s) published.` };
  });
}

export async function restoreVersion(key: string, recordId: string, revisionId: string) {
  return run(editPermission(key), async (user) => {
    await content.restoreRevision(collectionOf(key), recordId, revisionId, user);
    return { message: "Version loaded into the draft. Publish to make it live." };
  });
}

// --- Media -----------------------------------------------------------------

export async function listMedia(input: { q?: string; category?: string; sort?: string; page?: number }) {
  return run("content.edit", async () => {
    const q = input.q?.trim().slice(0, 100);
    const contains = { contains: q, mode: "insensitive" as const };
    const where: Prisma.MediaAssetWhereInput = {
      ...(input.category ? { category: input.category } : {}),
      ...(q ? { OR: [{ title: contains }, { alt: contains }, { description: contains }] } : {}),
    };
    const take = 40;
    const page = Math.max(0, Math.min(1000, Number(input.page) || 0));
    const orderBy: Prisma.MediaAssetOrderByWithRelationInput[] =
      input.sort === "name" ? [{ title: "asc" }] : input.sort === "size" ? [{ sizeBytes: "desc" }] : [{ sortOrder: "asc" }, { createdAt: "desc" }];
    const [items, total, groups] = await Promise.all([
      prisma.mediaAsset.findMany({ where, orderBy, take, skip: page * take }),
      prisma.mediaAsset.count({ where }),
      prisma.mediaAsset.groupBy({ by: ["category"], orderBy: { category: "asc" } }),
    ]);
    return { data: { items, total, pages: Math.ceil(total / take), categories: groups.map((g) => g.category) } };
  });
}
export async function getMediaByIds(ids: string[]) {
  return run("content.edit", async () => ({ data: await prisma.mediaAsset.findMany({ where: { id: { in: ids.slice(0, 100) } } }) }));
}
export async function getMediaUsage(mediaId: string) {
  return run("media.manage", async () => ({ data: await findMediaUsage(id.parse(mediaId)) }));
}

const mediaDetails = z.object({
  title: z.string().trim().min(1, "Enter a title.").max(120),
  alt: z.string().trim().max(250),
  description: z.string().trim().max(1000),
  category: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{1,40}$/, "Use lowercase letters, numbers and hyphens."),
  focalX: z.number().int().min(0).max(100),
  focalY: z.number().int().min(0).max(100),
  sortOrder: z.coerce.number().int().min(0).max(100_000),
  mobileVariantId: z.string().max(64).nullable(),
});

export async function updateMedia(mediaId: string, input: unknown) {
  return run("media.manage", async (user) => {
    const parsed = mediaDetails.safeParse(input);
    if (!parsed.success) throw new content.ContentError(parsed.error.issues[0].message);
    if (parsed.data.mobileVariantId === mediaId) throw new content.ContentError("An image cannot be its own mobile version.");
    const asset = await prisma.mediaAsset.update({ where: { id: mediaId }, data: parsed.data });
    await audit(user, "media.update", asset.title);
    refreshSite();
    return { message: "Image details saved." };
  });
}

const cropArea = z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1), width: z.number().gt(0).max(1), height: z.number().gt(0).max(1) });

/** Crops into a new asset, so places that use the original keep it. */
export async function cropMedia(mediaId: string, area: unknown) {
  return run<{ id: string }>("media.manage", async (user) => {
    const crop = cropArea.parse(area);
    const source = await prisma.mediaAsset.findUniqueOrThrow({ where: { id: mediaId } });
    const file = await storage().get(source.storageKey);
    if (!file) throw new content.ContentError("The image file is missing from storage.");
    const image = await processImage(Buffer.from(await new Response(file.stream).arrayBuffer()), undefined, crop);
    await storage().put(image.key, image.body, image.mimeType);
    const asset = await prisma.mediaAsset.create({
      data: {
        title: `${source.title} (cropped)`.slice(0, 120), alt: source.alt, description: source.description, category: source.category,
        storageKey: image.key, mimeType: image.mimeType, width: image.width, height: image.height, sizeBytes: image.body.length,
      },
    });
    await audit(user, "media.crop", asset.title);
    return { message: "Cropped copy added to the library.", data: { id: asset.id } };
  });
}

export async function deleteMedia(mediaId: string) {
  return run("media.manage", async (user) => {
    const usage = await findMediaUsage(id.parse(mediaId));
    if (usage.length) throw new content.ContentError(`Still in use: ${usage.slice(0, 4).map((u) => `${u.label} – ${u.title}`).join("; ")}. Replace it there first.`);
    const asset = await prisma.mediaAsset.delete({ where: { id: mediaId } });
    await storage().remove(asset.storageKey);
    await audit(user, "media.delete", asset.title);
    return { message: "Image deleted." };
  });
}

// --- Enquiries ---------------------------------------------------------------

export async function setEnquiryStatus(enquiryId: string, status: string) {
  return run("enquiries.manage", async (user) => {
    const match = ENQUIRY_STATUSES.find((s) => s.value === status);
    if (!match) throw new content.ContentError("Unknown status.");
    const enquiry = await prisma.contactEnquiry.update({ where: { id: enquiryId }, data: { status: match.value } });
    await audit(user, "enquiry.status", enquiry.name, match.label);
    revalidatePath("/admin/enquiries", "layout");
    return { message: `Status set to ${match.label}.` };
  });
}

export async function addEnquiryNote(enquiryId: string, body: string) {
  return run("enquiries.manage", async (user) => {
    const text = z.string().trim().min(1).max(4000).safeParse(body);
    if (!text.success) throw new content.ContentError("Write a note first.");
    await prisma.enquiryNote.create({ data: { enquiryId: id.parse(enquiryId), authorId: user.id, body: text.data } });
    revalidatePath("/admin/enquiries", "layout");
    return { message: "Note added." };
  });
}

// --- Admin users ---------------------------------------------------------------

const userInput = z.object({
  name: z.string().trim().min(2, "Enter a name.").max(100),
  email: z.email("Enter a valid email address.").max(200).transform((v) => v.toLowerCase()),
  roleId: z.string().min(1, "Choose a role."),
  active: z.boolean(),
  password: z.string(),
});

async function assertOwnerRemains(exceptId: string) {
  const others = await prisma.adminUser.count({ where: { id: { not: exceptId }, active: true, role: { key: "owner" } } });
  if (!others) throw new content.ContentError("At least one active owner is needed. Make someone else an owner first.");
}

export async function saveUser(userId: string | null, input: unknown) {
  return run("users.manage", async (user) => {
    const parsed = userInput.safeParse(input);
    if (!parsed.success) throw new content.ContentError(parsed.error.issues[0].message);
    const { password, ...data } = parsed.data;
    const problem = password || !userId ? passwordProblem(password) : null;
    if (problem) throw new content.ContentError(`Password: ${problem}`);
    const role = await prisma.role.findUnique({ where: { id: data.roleId } });
    if (!role) throw new content.ContentError("Choose a role.");
    if (userId && (!data.active || role.key !== "owner")) await assertOwnerRemains(userId);
    const passwordHash = password ? await hashPassword(password) : undefined;
    try {
      if (userId) {
        await prisma.adminUser.update({
          where: { id: userId },
          data: { ...data, ...(passwordHash ? { passwordHash } : {}), ...(passwordHash || !data.active ? { sessions: { deleteMany: {} } } : {}) },
        });
      } else await prisma.adminUser.create({ data: { ...data, passwordHash: passwordHash! } });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new content.ContentError("This email address already has an account.");
      throw e;
    }
    await audit(user, userId ? "user.update" : "user.create", data.email, role.name);
    revalidatePath("/admin/users");
    return { message: userId ? "User saved." : "User created. Share the password with them securely." };
  });
}

export async function deleteUser(userId: string) {
  return run("users.manage", async (user) => {
    if (userId === user.id) throw new content.ContentError("You cannot delete your own account.");
    await assertOwnerRemains(userId);
    const removed = await prisma.adminUser.delete({ where: { id: userId } });
    await audit(user, "user.delete", removed.email);
    revalidatePath("/admin/users");
    return { message: "User deleted." };
  });
}

export async function changeOwnPassword(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Your session has expired. Please sign in again." };
  if (!(await allow("password", user.id, 8, 900))) return { ok: false, message: "Too many attempts. Please wait a few minutes." };
  const account = await prisma.adminUser.findUniqueOrThrow({ where: { id: user.id } });
  if (!(await verifyPassword(String(form.get("current") ?? "").slice(0, 200), account.passwordHash))) return { ok: false, message: "The current password is incorrect." };
  const next = String(form.get("next") ?? "");
  if (next !== form.get("repeat")) return { ok: false, message: "The new passwords do not match." };
  const problem = passwordProblem(next);
  if (problem) return { ok: false, message: problem };
  await prisma.adminUser.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(next), sessions: { deleteMany: {} } } });
  await createSession(user.id);
  await audit(user, "user.password");
  return { ok: true, message: "Password changed. Other devices have been signed out." };
}
