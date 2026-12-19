import { isValidKey, storage } from "@/lib/storage";

const TYPES: Record<string, string> = { webp: "image/webp", png: "image/png", jpg: "image/jpeg", avif: "image/avif" };

/** Keys are random and never reused (replacing an image creates a new key), so responses can be cached forever. */
export async function GET(_: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join("/");
  if (!isValidKey(key)) return new Response("Not found", { status: 404 });
  const file = await storage().get(key);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(file.stream, {
    headers: {
      "Content-Type": TYPES[key.split(".").pop()!],
      "Cache-Control": "public, max-age=31536000, immutable",
      ...(file.size ? { "Content-Length": String(file.size) } : {}),
    },
  });
}
