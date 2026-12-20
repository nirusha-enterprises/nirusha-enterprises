import { randomBytes } from "node:crypto";
import sharp from "sharp";

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const ACCEPTED_TYPES: Record<string, string[]> = {
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
  "image/avif": ["avif"],
};
const MAX_EDGE = 3200;
const MIN_EDGE = 16;

export class UploadError extends Error {}

export type CropArea = { x: number; y: number; width: number; height: number };
export type ProcessedImage = { key: string; body: Buffer; mimeType: string; width: number; height: number };

/**
 * Validates an upload by actually decoding it, then re-encodes it. Re-encoding strips metadata
 * (including GPS) and discards anything appended to the file. SVG is refused: it can carry scripts.
 */
export async function processImage(
  input: Buffer,
  file?: { name: string; type: string },
  crop?: CropArea,
): Promise<ProcessedImage> {
  if (input.length > MAX_UPLOAD_BYTES) throw new UploadError("The file is larger than 15 MB.");
  if (file) {
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!ACCEPTED_TYPES[file.type]?.includes(extension))
      throw new UploadError("Unsupported file. Upload a JPG, PNG, WebP or AVIF image.");
  }
  try {
    const source = sharp(input, { limitInputPixels: 80_000_000, failOn: "error" });
    const meta = await source.metadata();
    if (!["jpeg", "png", "webp", "heif", "avif"].includes(meta.format as string))
      throw new UploadError("The file content is not a supported image.");
    if (!meta.width || !meta.height || meta.width < MIN_EDGE || meta.height < MIN_EDGE)
      throw new UploadError(`Images must be at least ${MIN_EDGE}px on each side.`);

    let image = source.rotate();
    if (crop) {
      const oriented = await image.toBuffer({ resolveWithObject: true });
      const { width: fullWidth, height: fullHeight } = oriented.info;
      const left = Math.round(crop.x * fullWidth);
      const top = Math.round(crop.y * fullHeight);
      const width = Math.min(Math.round(crop.width * fullWidth), fullWidth - left);
      const height = Math.min(Math.round(crop.height * fullHeight), fullHeight - top);
      if (width < MIN_EDGE || height < MIN_EDGE) throw new UploadError("The crop area is too small.");
      image = sharp(oriented.data).extract({ left, top, width, height });
    }
    const { data, info } = await image
      .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 90, alphaQuality: 95, effort: 4 })
      .toBuffer({ resolveWithObject: true });
    const now = new Date();
    const month = String(now.getUTCMonth() + 1).padStart(2, "0");
    const key = `${now.getUTCFullYear()}/${month}/${randomBytes(12).toString("hex")}.webp`;
    return { key, body: data, mimeType: "image/webp", width: info.width, height: info.height };
  } catch (e) {
    if (e instanceof UploadError) throw e;
    throw new UploadError("The image could not be read. It may be damaged or not a real image file.");
  }
}
