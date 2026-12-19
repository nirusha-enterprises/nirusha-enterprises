import { cleanHtml } from "@/lib/validation/sanitize";

/** Sanitised again at render time, so unsafe markup cannot reach visitors even if it got into the database another way. */
export function RichText({ html, className = "" }: { html: string; className?: string }) {
  if (!html) return null;
  return <div className={`rich ${className}`} dangerouslySetInnerHTML={{ __html: cleanHtml(html) }} />;
}
