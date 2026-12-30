import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TextPage } from "@/components/website/text-page";
import { getPage } from "@/lib/content/public";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };
/** Pages with a dedicated layout have their own routes. "home" lives at "/". */
const RESERVED = ["home", "about", "products", "industries", "blogs", "faq", "contact", "get-a-quote", "partner-with-us"];
const find = async (slug: string) => (RESERVED.includes(slug) ? notFound() : ((await getPage(slug)) ?? notFound()));

/** Empty on purpose: each page is rendered on its first visit and then cached until the next publish. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await find((await params).slug);
  return pageMetadata(page.key, { title: page.title, description: page.intro, image: page.image });
}

export default async function ContentPage({ params }: Props) {
  return <TextPage page={await find((await params).slug)} />;
}
