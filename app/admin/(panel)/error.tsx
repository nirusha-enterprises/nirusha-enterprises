"use client";

export default function PanelError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="a-card p-8 text-center" role="alert">
      <h1>This page could not be loaded</h1>
      <p className="mx-auto mt-2 mb-5 max-w-md text-muted">The database or the server did not answer. Nothing has been lost; saved drafts are still there.</p>
      <button type="button" className="a-btn primary" onClick={reset}>Try again</button>
    </div>
  );
}
