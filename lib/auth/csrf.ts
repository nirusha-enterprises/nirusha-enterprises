import "server-only";

/**
 * Server actions are origin-checked by Next.js. Route handlers that change state call this:
 * browsers always send Origin on cross-site POSTs, so a mismatch means a forged request.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return origin === process.env.NEXT_PUBLIC_SITE_URL || new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}
