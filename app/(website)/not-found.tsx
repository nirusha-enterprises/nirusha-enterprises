import Link from "next/link";
import { PageHero } from "@/components/website/page-hero";

export default function NotFound() {
  return (
    <>
      <PageHero heading="This page is not available" intro="It may have moved, or the item is no longer offered." />
      <div className="wrap flex flex-wrap gap-4 py-12">
        <Link href="/products" className="btn btn-gold btn-md">See all products</Link>
        <Link href="/contact" className="btn btn-outline btn-md">Contact us</Link>
      </div>
    </>
  );
}
