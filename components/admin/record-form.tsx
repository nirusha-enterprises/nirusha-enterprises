"use client";

import { Eye, Globe, History, Monitor, Save, Smartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { contentAction, restoreVersion, saveContent } from "@/app/admin/actions";
import { getCollection, type Field } from "@/lib/content/collections";
import { FieldInput } from "./fields";
import type { Asset } from "./media";
import { StatusBadge, type Status } from "./parts";
import { Dialog, useAction, useUi, When } from "./ui";

type Revision = { id: string; action: string; userName: string; createdAt: string };
export type RecordFormProps = {
  collectionKey: string;
  id: string | null;
  initial: Record<string, unknown>;
  status: Status | null;
  removable: boolean;
  updatedAt?: string;
  updatedBy?: string;
  publishedAt?: string | null;
  media: Asset[];
  relations: Record<string, { value: string; label: string }[]>;
  revisions: Revision[];
  canPublish: boolean;
  canUpload: boolean;
  canPreview: boolean;
};

const slugify = (v: string) => v.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100);
const REVISION_LABEL: Record<string, string> = { create: "Created", save: "Draft saved", publish: "Published", discard: "Draft discarded", restore: "Older version restored" };

export function RecordForm(props: RecordFormProps) {
  const { id, initial, status } = props;
  const c = getCollection(props.collectionKey)!;
  const router = useRouter();
  const { pending, run } = useAction();
  const { confirm } = useUi();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [media, setMedia] = useState(() => Object.fromEntries(props.media.map((a) => [a.id, a])));
  const [preview, setPreview] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(!!id);
  const form = useRef<HTMLFormElement>(null);
  const dirty = useMemo(() => JSON.stringify(values) !== JSON.stringify(initial), [values, initial]);
  const archived = status === "archived";

  // Warn before unsaved edits are lost: closing the tab, or following a link inside the panel.
  useEffect(() => {
    if (!dirty || pending) return;
    const unload = (e: BeforeUnloadEvent) => e.preventDefault();
    const click = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.("a[href]");
      if (!link || link.getAttribute("target") === "_blank") return;
      if (!window.confirm("You have unsaved changes. Leave without saving?")) { e.preventDefault(); e.stopPropagation(); }
    };
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", click, true);
    return () => { window.removeEventListener("beforeunload", unload); document.removeEventListener("click", click, true); };
  }, [dirty, pending]);

  const set = (f: Field, value: unknown) => {
    if (f.type === "slug") setSlugTouched(true);
    setValues((v) => {
      const next = { ...v, [f.name]: value };
      if (!slugTouched && c.slugField && f.name === c.titleField) next[c.slugField] = slugify(String(value));
      return next;
    });
    if (errors[f.name]) setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== f.name)));
  };

  const failed = (r: { errors?: Record<string, string> }) => {
    setErrors(r.errors ?? {});
    const first = Object.keys(r.errors ?? {})[0];
    if (first) requestAnimationFrame(() => {
      const el = form.current?.querySelector(`[data-field="${first}"], #f-${first}`);
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
      el?.querySelector<HTMLElement>("input, textarea, select")?.focus({ preventScroll: true });
    });
  };
  const save = (intent: "draft" | "publish", then?: () => void) =>
    run(() => saveContent(c.key, id, values, intent, props.updatedAt), {
      failed,
      done: (data) => {
        setErrors({});
        if (!id && data) router.replace(`/admin/${c.key}/${data.id}`);
        then?.();
      },
    });
  const act = (action: Parameters<typeof contentAction>[2], done?: (d?: { id: string }) => void) => run(() => contentAction(c.key, id!, action), { done });
  const openPreview = () => {
    const path = c.previewPath(values);
    if (dirty) save("draft", () => setPreview(path));
    else setPreview(path);
  };
  const ask = async (action: "unpublish" | "discard" | "archive") => {
    const text = {
      unpublish: { title: "Unpublish this entry?", body: "It disappears from the website right away. The content is kept as a draft.", action: "Unpublish" },
      discard: { title: "Discard the draft?", body: "All changes since the last publish are dropped and the live version is loaded again. The draft stays in the history.", action: "Discard draft", danger: true },
      archive: { title: "Archive this entry?", body: "It is taken off the website and moved to the archive. You can restore it at any time.", action: "Archive" },
    }[action];
    if (await confirm(text)) act(action, action === "archive" ? () => router.push(`/admin/${c.key}`) : undefined);
  };

  const groups = useMemo(() => {
    const map = new Map<string, Field[]>();
    for (const f of c.fields) map.set(f.group ?? "", [...(map.get(f.group ?? "") ?? []), f]);
    return [...map];
  }, [c]);
  const visible = (f: Field) => !f.when || f.when.in.includes(String(values[f.when.field]));
  const ctx = { media, relations: props.relations, canUpload: props.canUpload, isNew: !id, addMedia: (a: Asset) => setMedia((m) => ({ ...m, [a.id]: a })) };

  return (
    <form ref={form} noValidate onSubmit={(e) => { e.preventDefault(); save("draft"); }} className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <fieldset disabled={pending || archived} className="min-w-0 space-y-5">
        {groups.map(([group, fields]) => {
          const shown = fields.filter(visible);
          if (!shown.length) return null;
          return (
            <section key={group} className="a-card space-y-5 p-5">
              {group && <h2>{group}</h2>}
              {shown.map((f) => <FieldInput key={f.name} field={f} value={values[f.name]} error={errors[f.name]} onChange={(v) => set(f, v)} ctx={ctx} />)}
            </section>
          );
        })}
      </fieldset>

      <aside className="space-y-5 xl:sticky xl:top-6">
        <section className="a-card space-y-3 p-5" aria-label="Publishing">
          <div className="flex flex-wrap items-center gap-2">
            {status ? <StatusBadge status={status} /> : <span className="a-badge draft">New</span>}
            {dirty && <span className="a-badge changed">Not saved yet</span>}
          </div>
          {archived ? (
            <>
              <p className="text-muted">This entry is archived. Restore it to edit or publish it.</p>
              <button type="button" className="a-btn w-full" disabled={pending} onClick={() => act("unarchive")}>Restore from archive</button>
            </>
          ) : (
            <>
              <button type="submit" className="a-btn w-full" disabled={pending || (!!id && !dirty)}><Save />{pending ? "Working…" : "Save draft"}</button>
              {props.canPublish ? (
                <button type="button" className="a-btn gold w-full" disabled={pending || (!dirty && status === "live")} onClick={() => save("publish")}><Globe />{dirty || !id ? "Save and publish" : "Publish"}</button>
              ) : <p className="a-help">Your role can prepare drafts. A publisher makes them live.</p>}
              {id && props.canPreview && <button type="button" className="a-btn w-full" disabled={pending} onClick={openPreview}><Eye />{dirty ? "Save draft and preview" : "Preview"}</button>}
              {status === "changed" && <button type="button" className="a-btn ghost w-full" disabled={pending} onClick={() => ask("discard")}>Discard draft</button>}
              {props.canPublish && props.removable && (status === "live" || status === "changed") && <button type="button" className="a-btn ghost w-full" disabled={pending} onClick={() => ask("unpublish")}>Unpublish</button>}
              {props.canPublish && props.removable && id && <button type="button" className="a-btn ghost danger w-full" disabled={pending} onClick={() => ask("archive")}>Archive</button>}
            </>
          )}
          {id && (
            <dl className="space-y-1 border-t border-[#eee6da] pt-3 text-[13px] text-muted">
              <div>Last updated <When value={props.updatedAt ?? null} />{props.updatedBy && ` by ${props.updatedBy}`}</div>
              <div>Published: <When value={props.publishedAt ?? null} empty="never" /></div>
            </dl>
          )}
        </section>
        {props.revisions.length > 0 && (
          <details className="a-card p-5">
            <summary className="flex cursor-pointer items-center gap-2 font-semibold"><History size={16} />Version history</summary>
            <ul className="mt-3 max-h-80 space-y-3 overflow-y-auto text-[13px]">
              {props.revisions.map((r, i) => (
                <li key={r.id} className="flex items-start justify-between gap-2">
                  <span><span className="font-medium">{REVISION_LABEL[r.action] ?? r.action}</span><br /><span className="text-muted"><When value={r.createdAt} />{r.userName && `, ${r.userName}`}</span></span>
                  {i > 0 && !archived && (
                    <button type="button" className="a-btn small" disabled={pending}
                      onClick={async () => { if (await confirm({ title: "Restore this version?", body: "It is loaded into the draft. The live website changes only when you publish. Your current draft stays in the history.", action: "Restore" })) run(() => restoreVersion(c.key, id!, r.id)); }}
                    >Restore</button>
                  )}
                </li>
              ))}
            </ul>
          </details>
        )}
      </aside>
      {preview && <PreviewDialog path={preview} onClose={() => setPreview(null)} />}
    </form>
  );
}

/** The real website in draft mode, at desktop or phone width. */
function PreviewDialog({ path, onClose }: { path: string; onClose: () => void }) {
  const [phone, setPhone] = useState(false);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const holder = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    const observer = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const src = `/api/preview?path=${encodeURIComponent(path)}`;
  const width = phone ? 390 : 1440;
  const scale = box ? Math.min(1, box.w / width) : 1;
  const close = () => { fetch("/api/preview?exit=1").catch(() => {}); onClose(); };
  return (
    <Dialog title="Preview with unpublished drafts" width="min(1500px, 96vw)" onClose={close}>
      <div className="mb-3 flex flex-wrap gap-2">
        <button type="button" className={`a-btn small ${phone ? "" : "primary"}`} aria-pressed={!phone} onClick={() => setPhone(false)}><Monitor />Desktop</button>
        <button type="button" className={`a-btn small ${phone ? "primary" : ""}`} aria-pressed={phone} onClick={() => setPhone(true)}><Smartphone />Mobile</button>
        <a className="a-btn small ghost" href={src} target="_blank" rel="noopener">Open in a new tab</a>
      </div>
      <div ref={holder} className="h-[74vh] overflow-hidden rounded-lg border border-[#e6ddd0] bg-[#ebe3d7]">
        {box && <iframe title="Website preview" src={src} className="origin-top-left bg-white" style={{ width, height: box.h / scale, transform: `scale(${scale})`, marginLeft: Math.max(0, (box.w - width * scale) / 2) }} />}
      </div>
    </Dialog>
  );
}
