import type { Metadata } from "next";
import { ContactPage, type ContactQuery } from "@/components/website/contact-page";
import { getPage } from "@/lib/content/public";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPage("contact");
  return pageMetadata("contact", { title: page?.title ?? "Contact", description: page?.intro });
}

export default function Page({ searchParams }: { searchParams: ContactQuery }) {
  return <ContactPage pageKey="contact" fallback="Contact" searchParams={searchParams} />;
}
