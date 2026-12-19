import Link from "next/link";

export function PageHeader({ title, description, children }: { title: string; description?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <div className="max-w-2xl min-w-0">
        <h1>{title}</h1>
        {description && <p className="mt-1.5 text-muted">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="a-card border-dashed px-6 py-12 text-center">
      <p className="font-semibold">{title}</p>
      {children && <div className="mx-auto mt-1.5 max-w-md text-muted">{children}</div>}
    </div>
  );
}

export type Status = "live" | "changed" | "draft" | "archived";
const STATUS: Record<Status, [string, string]> = {
  live: ["Published", "live"],
  changed: ["Unpublished changes", "changed"],
  draft: ["Draft", "draft"],
  archived: ["Archived", ""],
};
export function StatusBadge({ status }: { status: Status }) {
  return <span className={`a-badge ${STATUS[status][1]}`}>{STATUS[status][0]}</span>;
}

export function Pager({ page, pages, href }: { page: number; pages: number; href: (page: number) => string }) {
  if (pages < 2) return null;
  return (
    <nav className="mt-5 flex items-center justify-center gap-3" aria-label="Pages">
      {page > 1 && <Link className="a-btn small" href={href(page - 1)}>Previous</Link>}
      <span className="text-muted">Page {page} of {pages}</span>
      {page < pages && <Link className="a-btn small" href={href(page + 1)}>Next</Link>}
    </nav>
  );
}
