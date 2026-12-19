import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { authorize, ForbiddenError } from "@/lib/auth/session";
import { isSameOrigin } from "@/lib/auth/csrf";
import { storage } from "@/lib/storage";
import { MAX_UPLOAD_BYTES, processImage, UploadError } from "@/lib/storage/images";

const category = z.string().regex(/^[a-z0-9-]{1,40}$/).catch("general");
const fail = (error: string, status: number) => Response.json({ error }, { status });

/** Upload a new image, or replace the file behind an existing one (form field `replace`). */
export async function POST(request: Request) {
  try {
    if (!isSameOrigin(request)) return fail("Request refused.", 403);
    const user = await authorize("media.manage");
    if (Number(request.headers.get("content-length") ?? 0) > MAX_UPLOAD_BYTES + 100_000)
      return fail("The file is larger than 15 MB.", 413);

    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return fail("No file received.", 400);
    const image = await processImage(Buffer.from(await file.arrayBuffer()), file);
    const details = { storageKey: image.key, mimeType: image.mimeType, width: image.width, height: image.height, sizeBytes: image.body.length };

    const replaceId = form.get("replace");
    if (typeof replaceId === "string" && replaceId) {
      const existing = await prisma.mediaAsset.findUnique({ where: { id: replaceId } });
      if (!existing) return fail("The image to replace no longer exists.", 404);
      await storage().put(image.key, image.body, image.mimeType);
      const asset = await prisma.mediaAsset.update({ where: { id: existing.id }, data: details });
      await storage().remove(existing.storageKey);
      await audit(user, "media.replace", asset.title);
      revalidatePath("/", "layout");
      return Response.json({ asset });
    }

    await storage().put(image.key, image.body, image.mimeType);
    const title = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim().slice(0, 120) || "Untitled";
    const asset = await prisma.mediaAsset.create({ data: { ...details, title, category: category.parse(form.get("category")) } });
    await audit(user, "media.upload", asset.title);
    return Response.json({ asset });
  } catch (e) {
    if (e instanceof ForbiddenError) return fail(e.message, 403);
    if (e instanceof UploadError) return fail(e.message, 422);
    console.error(e);
    return fail("The upload failed. Please try again.", 500);
  }
}
