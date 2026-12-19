"use client";

export default function WebsiteError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="wrap py-40 text-center">
      <h1 className="serif text-4xl">Something went wrong</h1>
      <p className="mt-3 text-muted">Please try again in a moment.</p>
      <button type="button" onClick={reset} className="btn btn-gold btn-md mt-7">Try again</button>
    </div>
  );
}
