import type { Metadata } from "next";
import { ContactPage, type ContactQuery } from "@/components/website/contact-page";
import { getPage } from "@/lib/content/public";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPage("get-a-quote");
  return pageMetadata("get-a-quote", { title: page?.title ?? "Get a Quote", description: page?.intro });
}

export default function QuotePage({ searchParams }: { searchParams: ContactQuery }) {
  return <ContactPage pageKey="get-a-quote" fallback="Get a Quote" searchParams={searchParams} interest="quote" />;
}
