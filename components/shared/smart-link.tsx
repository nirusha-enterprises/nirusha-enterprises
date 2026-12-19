import Link from "next/link";
import type { ComponentProps } from "react";

/** Internal addresses navigate client-side; everything else is a normal link. */
export function SmartLink({ href, newTab, ...props }: Omit<ComponentProps<"a">, "href"> & { href: string; newTab?: boolean }) {
  const target = newTab ? { target: "_blank", rel: "noopener noreferrer" } : {};
  if (href.startsWith("/")) return <Link href={href} {...target} {...props} />;
  return <a href={href} {...target} {...props} />;
}
