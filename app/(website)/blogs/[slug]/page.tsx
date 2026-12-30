import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CmsImage } from "@/components/shared/cms-image";
import { RichText } from "@/components/shared/rich-text";
import { PageHero } from "@/components/website/page-hero";
import { getPosts } from "@/lib/content/public";
import { buildMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };
const find = async (slug: string) => (await getPosts()).find((p) => p.slug === slug) ?? notFound();

/** Empty on purpose: each page is rendered on its first visit and then cached until the next publish. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await find((await params).slug);
  return buildMetadata({
    title: p.seoTitle || p.title, description: p.seoDescription || p.excerpt, path: `/blogs/${p.slug}`,
    image: p.image, canonical: p.canonicalUrl, noIndex: p.noIndex, type: "article",
  });
}

export default async function BlogPostPage({ params }: Props) {
  const post = await find((await params).slug);
  const others = (await getPosts()).filter((p) => p.id !== post.id).slice(0, 3);
  return (
    <>
      <PageHero heading={post.title} crumbs={[{ label: "Blogs", href: "/blogs" }, { label: post.title }]} />
      <div className="wrap max-w-[860px] py-12 lg:py-16">
        {post.image && <div className="relative mb-10 aspect-[21/9] overflow-hidden rounded-xl"><CmsImage media={post.image} sizes="(min-width: 860px) 780px, 100vw" alt="" /></div>}
        <RichText html={post.body} className="text-[17px] leading-relaxed" />
        {others.length > 0 && (
          <nav aria-label="More blogs" className="mt-14 border-t border-[var(--line)] pt-8">
            <h2 className="serif text-2xl">More blogs</h2>
            <ul className="mt-4 space-y-3">
              {others.map((p) => <li key={p.id}><Link href={`/blogs/${p.slug}`} className="arrow-link text-gold-deep">{p.title} <ArrowRight aria-hidden /></Link></li>)}
            </ul>
          </nav>
        )}
      </div>
    </>
  );
}
