import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { CmsImage } from "@/components/shared/cms-image";
import { Reveal } from "@/components/website/motion";
import { heroProps, PageHero } from "@/components/website/page-hero";
import { getPageWithBanner } from "@/lib/content/page-data";
import { getPosts } from "@/lib/content/public";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { page } = await getPageWithBanner("blogs");
  return pageMetadata("blogs", { title: page?.title ?? "Blogs", description: page?.intro });
}

export default async function BlogsPage() {
  const [{ page, banner }, posts] = await Promise.all([getPageWithBanner("blogs"), getPosts()]);
  return (
    <>
      <PageHero {...heroProps(page, "Blogs", banner)} />
      <ul className="wrap grid gap-7 py-12 md:grid-cols-2 lg:py-16">
        {posts.map((p, i) => (
          <Reveal as="li" key={p.id} delay={(i % 2) * 0.07}>
            <article className="post-card">
              {p.image && <div className="relative aspect-[16/9] overflow-hidden"><CmsImage media={p.image} sizes="(min-width: 768px) 50vw, 100vw" alt="" /></div>}
              <div className="flex flex-1 flex-col p-6 sm:p-7">
                <h2 className="serif text-[25px] leading-snug">{p.title}</h2>
                {p.excerpt && <p className="mt-3 mb-5 leading-relaxed text-muted">{p.excerpt}</p>}
                <span className="arrow-link mt-auto text-gold-deep" aria-hidden>Read more <ArrowRight /></span>
              </div>
              <Link href={`/blogs/${p.slug}`} className="absolute inset-0 z-1 rounded-xl" aria-label={`Read more: ${p.title}`} />
            </article>
          </Reveal>
        ))}
      </ul>
    </>
  );
}
