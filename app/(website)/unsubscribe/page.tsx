import type { Metadata } from "next";
import { PageHero } from "@/components/website/page-hero";
import { unsubscribe } from "../actions";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };

/** Target of the unsubscribe link for future campaigns: /unsubscribe?token=… (asks first, so mail scanners cannot unsubscribe people). */
export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ token?: string; done?: string }> }) {
  const { token, done } = await searchParams;
  return (
    <>
      <PageHero heading="Newsletter" />
      <div className="wrap py-12">
        {done ? <p className="text-lg">You have been unsubscribed.</p> : token ? (
          <form action={unsubscribe}>
            <input type="hidden" name="token" value={token} />
            <p className="mb-5 text-lg">Do you want to stop receiving our newsletter?</p>
            <button className="btn btn-gold btn-md">Unsubscribe</button>
          </form>
        ) : <p className="text-lg">Please use the unsubscribe link from one of our emails.</p>}
      </div>
    </>
  );
}
