"use client";

/* eslint-disable @next/next/no-img-element -- see media.tsx */
import { Archive, ArchiveRestore, ArrowDown, ArrowUp, Copy, Globe, GlobeLock, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { contentAction } from "@/app/admin/actions";
import { Icon } from "@/components/shared/icon";
import { StatusBadge, type Status } from "./parts";
import { useAction, useUi, When } from "./ui";

export type ListRow = {
  id: string;
  title: string;
  subtitle: string;
  icon?: string;
  thumb?: string | null;
  group: string;
  groupLabel: string;
  parent: string | null;
  status: Status;
  flag?: string;
  removable: boolean;
  updatedAt: string;
  updatedBy: string;
};

export function CollectionList({ collection, rows, filters, canPublish }: {
  /** groupedOrder: each filter group (placement, menu) has its own order */
  collection: { key: string; singular: string; fixed: boolean; images: boolean; groupedOrder: boolean };
  rows: ListRow[];
  filters: { value: string; label: string }[];
  canPublish: boolean;
}) {
  const router = useRouter();
  const { pending, run } = useAction();
  const { confirm } = useUi();
  const [q, setQ] = useState("");
  const [group, setGroup] = useState("");
  const [status, setStatus] = useState<"" | Status>("");
  const [sort, setSort] = useState("order");

  const term = q.trim().toLowerCase();
  let shown = rows.filter(
    (r) =>
      (status === "archived" ? r.status === "archived" : r.status !== "archived" && (!status || r.status === status)) &&
      (!group || r.group === group) &&
      (!term || `${r.title} ${r.subtitle} ${r.groupLabel}`.toLowerCase().includes(term)),
  );
  if (sort === "name") shown = shown.toSorted((a, b) => a.title.localeCompare(b.title));
  if (sort === "updated") shown = shown.toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const canMove = sort === "order" && !term && !status && (!group || collection.groupedOrder);
  const archived = rows.filter((r) => r.status === "archived").length;

  const act = (id: string, action: Parameters<typeof contentAction>[2], done?: (d: { id: string } | undefined) => void) =>
    run(() => contentAction(collection.key, id, action), { done });
  const ask = async (r: ListRow, action: "archive" | "delete" | "unpublish") => {
    const text = {
      archive: { title: "Archive this entry?", body: `“${r.title}” is taken off the website and moved to the archive. You can restore it at any time.`, action: "Archive" },
      delete: { title: "Delete for good?", body: `“${r.title}” and its version history will be deleted. This cannot be undone.`, action: "Delete", danger: true },
      unpublish: { title: "Unpublish this entry?", body: `“${r.title}” disappears from the website right away. The content is kept as a draft.`, action: "Unpublish" },
    }[action];
    if (await confirm(text)) act(r.id, action);
  };

  return (
    <>
      <div className="mb-3 flex flex-wrap gap-2">
        <input type="search" aria-label="Search" placeholder="Search" className="a-input !w-auto min-w-40 flex-1" value={q} onChange={(e) => setQ(e.target.value)} />
        {filters.length > 0 && (
          <select aria-label="Filter" className="a-input !w-auto" value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="">All</option>
            {filters.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
          </select>
        )}
        <select aria-label="Status" className="a-input !w-auto" value={status} onChange={(e) => setStatus(e.target.value as Status | "")}>
          <option value="">Any status</option>
          <option value="live">Published</option>
          <option value="changed">Unpublished changes</option>
          <option value="draft">Draft</option>
          {!collection.fixed && <option value="archived">Archived ({archived})</option>}
        </select>
        <select aria-label="Sort" className="a-input !w-auto" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="order">Display order</option>
          <option value="name">Name</option>
          <option value="updated">Last updated</option>
        </select>
      </div>

      {!shown.length ? (
        <div className="a-card border-dashed px-6 py-12 text-center text-muted">
          {rows.length > archived || status === "archived" ? "Nothing matches these filters." : `No ${collection.singular} yet. Add the first one to get started.`}
        </div>
      ) : (
        <ul className="a-card divide-y divide-[#eee6da]" aria-busy={pending}>
          {shown.map((r) => {
            const siblings = shown.filter((s) => (!collection.groupedOrder || s.group === r.group) && s.parent === r.parent);
            return (
              <li key={r.id} data-row={r.id} className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5 sm:px-4 ${r.parent ? "sm:pl-12" : ""}`}>
                {collection.images && (
                  <span className="a-checker h-11 w-16 shrink-0 overflow-hidden rounded">{r.thumb && <img src={r.thumb} alt="" className="size-full object-cover" />}</span>
                )}
                {r.icon && <Icon name={r.icon} className="size-5 shrink-0 text-gold-deep" />}
                <div className="min-w-0 flex-1 basis-48">
                  <Link href={`/admin/${collection.key}/${r.id}`} className="block truncate font-semibold hover:underline">{r.title}</Link>
                  <span className="block truncate text-[13px] text-muted">{[r.groupLabel, r.subtitle].filter(Boolean).join(" · ")}</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {r.flag && <span className="a-badge off">{r.flag}</span>}
                  <StatusBadge status={r.status} />
                </div>
                <span className="hidden w-44 text-right text-xs text-muted xl:block"><When value={r.updatedAt} />{r.updatedBy && <><br />{r.updatedBy}</>}</span>
                <div className="flex gap-0.5">
                  {r.status === "archived" ? (
                    <>
                      <Tool label={`Restore ${r.title}`} onClick={() => act(r.id, "unarchive")} disabled={pending}><ArchiveRestore /></Tool>
                      {canPublish && <Tool label={`Delete ${r.title}`} onClick={() => ask(r, "delete")} disabled={pending} danger><Trash2 /></Tool>}
                    </>
                  ) : (
                    <>
                      <Tool label={`Move ${r.title} up`} onClick={() => act(r.id, "up")} disabled={pending || !canMove || siblings[0] === r}><ArrowUp /></Tool>
                      <Tool label={`Move ${r.title} down`} onClick={() => act(r.id, "down")} disabled={pending || !canMove || siblings.at(-1) === r}><ArrowDown /></Tool>
                      {canPublish && r.status !== "live" && <Tool label={`Publish ${r.title}`} onClick={() => act(r.id, "publish")} disabled={pending}><Globe /></Tool>}
                      {!collection.fixed && (
                        <>
                          {canPublish && r.status === "live" && <Tool label={`Unpublish ${r.title}`} onClick={() => ask(r, "unpublish")} disabled={pending || !r.removable}><GlobeLock /></Tool>}
                          <Tool label={`Duplicate ${r.title}`} onClick={() => act(r.id, "duplicate", (d) => d && router.push(`/admin/${collection.key}/${d.id}`))} disabled={pending}><Copy /></Tool>
                          {canPublish && <Tool label={`Archive ${r.title}`} onClick={() => ask(r, "archive")} disabled={pending || !r.removable}><Archive /></Tool>}
                        </>
                      )}
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {!canMove && shown.length > 1 && status !== "archived" && <p className="a-help">To change the order, clear the search and filters and sort by display order.</p>}
    </>
  );
}

function Tool({ label, danger, ...props }: { label: string; danger?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" aria-label={label} title={label} className={`a-btn icon ghost ${danger ? "danger" : ""}`} {...props} />;
}

export function PublishPending({ collection, count }: { collection: string; count: number }) {
  const { pending, run } = useAction();
  if (!count) return null;
  return (
    <button type="button" className="a-btn gold" disabled={pending} onClick={() => run(() => contentAction(collection, "", "publishPending"))}>
      <Globe />{pending ? "Publishing…" : `Publish changes (${count})`}
    </button>
  );
}
