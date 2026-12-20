import { createReadStream } from "node:fs";
import { mkdir, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

/**
 * Storage abstraction. The rest of the app only knows storage keys; files are always
 * served through /media/<key>, so credentials and bucket names never reach the browser.
 */
export interface StorageDriver {
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  get(key: string): Promise<{ stream: ReadableStream; size?: number } | null>;
  remove(key: string): Promise<void>;
}

const KEY_PATTERN = /^[a-z0-9][a-z0-9/_-]*\.(webp|png|jpg|avif)$/;
export const isValidKey = (key: string) => KEY_PATTERN.test(key) && !key.includes("//");

function localDriver(): StorageDriver {
  const root = path.resolve(/* turbopackIgnore: true */ process.env.LOCAL_STORAGE_DIR || "./storage/media");
  const resolve = (key: string) => {
    const file = path.resolve(/* turbopackIgnore: true */ root, key);
    if (!isValidKey(key) || !file.startsWith(root + path.sep)) throw new Error("Invalid storage key");
    return file;
  };
  return {
    async put(key, body) {
      const file = resolve(key);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, body);
    },
    async get(key) {
      const file = resolve(key);
      const info = await stat(file).catch(() => null);
      if (!info?.isFile()) return null;
      return { stream: Readable.toWeb(createReadStream(file)) as ReadableStream, size: info.size };
    },
    async remove(key) {
      await unlink(resolve(key)).catch((e: NodeJS.ErrnoException) => {
        if (e.code !== "ENOENT") throw e;
      });
    },
  };
}

function s3Driver(): StorageDriver {
  const { S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_ENDPOINT, S3_REGION, S3_FORCE_PATH_STYLE } = process.env;
  if (!S3_BUCKET || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY)
    throw new Error("STORAGE_DRIVER=s3 needs S3_BUCKET, S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY.");
  const client = new S3Client({
    region: S3_REGION || "auto",
    endpoint: S3_ENDPOINT || undefined,
    forcePathStyle: S3_FORCE_PATH_STYLE === "true",
    credentials: { accessKeyId: S3_ACCESS_KEY_ID, secretAccessKey: S3_SECRET_ACCESS_KEY },
  });
  return {
    async put(Key, Body, ContentType) {
      await client.send(new PutObjectCommand({ Bucket: S3_BUCKET, Key, Body, ContentType }));
    },
    async get(Key) {
      if (!isValidKey(Key)) return null;
      try {
        const result = await client.send(new GetObjectCommand({ Bucket: S3_BUCKET, Key }));
        if (!result.Body) return null;
        return { stream: result.Body.transformToWebStream() as ReadableStream, size: result.ContentLength };
      } catch (e) {
        if ((e as Error).name === "NoSuchKey") return null;
        throw e;
      }
    },
    async remove(Key) {
      await client.send(new DeleteObjectCommand({ Bucket: S3_BUCKET, Key }));
    },
  };
}

let driver: StorageDriver | undefined;
export function storage(): StorageDriver {
  return (driver ??= process.env.STORAGE_DRIVER === "s3" ? s3Driver() : localDriver());
}
