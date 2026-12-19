import Link from "next/link";

export default function PanelNotFound() {
  return (
    <div className="a-card p-8 text-center">
      <h1>Not found</h1>
      <p className="mt-2 mb-5 text-muted">This entry does not exist or has been deleted.</p>
      <Link className="a-btn" href="/admin/dashboard">Back to the dashboard</Link>
    </div>
  );
}
