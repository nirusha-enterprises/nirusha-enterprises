import Link from "next/link";

export default function RootNotFound() {
  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <div>
        <h1 className="serif text-4xl">This page is not available</h1>
        <Link href="/" className="mt-5 inline-block text-gold-deep underline">Go to the homepage</Link>
      </div>
    </main>
  );
}
