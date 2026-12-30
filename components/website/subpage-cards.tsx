import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { SUBPAGES } from "@/lib/content/collections";
import { getPages } from "@/lib/content/public";
import { Reveal } from "./motion";

/** Links from a main page (About, Partner With Us) to the pages below it. */
export async function SubpageCards({ parent }: { parent: string }) {
  const pages = await getPages();
  const items = (SUBPAGES[parent] ?? []).flatMap((key) => pages.find((p) => p.key === key) ?? []);
  if (!items.length) return null;
  return (
    <ul className={`grid gap-6 sm:grid-cols-2 ${items.length === 3 ? "lg:grid-cols-3" : ""}`}>
      {items.map((p, i) => (
        <Reveal as="li" key={p.id} delay={i * 0.07}>
          <Link href={`/${p.key}`} className="subpage group">
            <h2 className="text-sm font-semibold tracking-[0.12em] text-gold-deep uppercase">{p.title}</h2>
            <p className="serif mt-3 text-[23px] leading-snug">{p.heading === p.title ? p.eyebrow : p.heading}</p>
            <ArrowRight aria-hidden className="mt-auto size-5 text-gold-deep transition-transform group-hover:translate-x-1" />
          </Link>
        </Reveal>
      ))}
    </ul>
  );
}
