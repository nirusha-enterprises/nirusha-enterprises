import sanitizeHtml from "sanitize-html";

const SAFE_HREF = /^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i;
export const isSafeUrl = (url: string) => SAFE_HREF.test(url) && !/[\s<>"'\\]/.test(url);

const ALIGN = { "text-align": [/^(left|center|right)$/] };

/** Allow-list matching what the admin rich-text editor can produce. */
export function cleanHtml(html: string): string {
  const out = sanitizeHtml(html, {
    allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "a", "ul", "ol", "li", "h2", "h3", "h4", "blockquote", "hr"],
    allowedAttributes: { a: ["href", "target", "rel"], p: ["style"], h2: ["style"], h3: ["style"], h4: ["style"] },
    allowedStyles: { p: ALIGN, h2: ALIGN, h3: ALIGN, h4: ALIGN },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: {
          href: attribs.href ?? "",
          ...(/^https?:/i.test(attribs.href ?? "") ? { target: "_blank", rel: "noopener noreferrer" } : {}),
        },
      }),
    },
  }).trim();
  return out === "<p></p>" ? "" : out;
}
