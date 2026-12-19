"use client";

/* eslint-disable @next/next/no-img-element -- admin thumbnails are requested at a fixed small size through the image optimiser URL */
import type { MediaAsset } from "@prisma/client";
import { Upload } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { listMedia } from "@/app/admin/actions";
import { Dialog, useUi } from "./ui";

export type Asset = MediaAsset;

export const mediaUrl = (a: Pick<Asset, "storageKey">) => `/media/${a.storageKey}`;
/** Widths must exist in next.config images.deviceSizes / imageSizes. */
export const thumb = (a: Pick<Asset, "storageKey">, w: 256 | 384 | 1280 = 384) => `/_next/image?url=${encodeURIComponent(mediaUrl(a))}&w=${w}&q=75`;
export const fileSize = (n: number) => (n < 1_000_000 ? `${Math.max(1, Math.round(n / 1000))} KB` : `${(n / 1_000_000).toFixed(1)} MB`);

/** XMLHttpRequest because fetch cannot report upload progress. */
function send(file: File, fields: Record<string, string>, onProgress: (percent: number) => void): Promise<Asset> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    for (const [k, v] of Object.entries(fields)) form.set(k, v);
    form.set("file", file);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/media");
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => (xhr.status === 200 && xhr.response?.asset ? resolve(xhr.response.asset) : reject(new Error(xhr.response?.error ?? "The upload failed.")));
    xhr.onerror = () => reject(new Error("No connection to the server."));
    xhr.send(form);
  });
}

type Job = { name: string; percent: number };

export function useUpload(onDone: (assets: Asset[]) => void) {
  const { toast } = useUi();
  const [jobs, setJobs] = useState<Job[]>([]);
  const upload = async (files: File[], fields: Record<string, string> = {}) => {
    const done: Asset[] = [];
    setJobs(files.map((f) => ({ name: f.name, percent: 0 })));
    for (const [i, file] of files.entries()) {
      try {
        done.push(await send(file, fields, (percent) => setJobs((j) => j.map((x, n) => (n === i ? { ...x, percent } : x)))));
        setJobs((j) => j.map((x, n) => (n === i ? { ...x, percent: 100 } : x)));
      } catch (e) {
        toast(`${file.name}: ${(e as Error).message}`, false);
      }
    }
    setJobs([]);
    if (done.length) {
      toast(fields.replace ? "Image replaced everywhere it is used." : `${done.length} image${done.length > 1 ? "s" : ""} uploaded.`);
      onDone(done);
    }
  };
  return { upload, jobs, busy: jobs.length > 0 };
}

export function UploadProgress({ jobs }: { jobs: Job[] }) {
  return jobs.map((j, i) => (
    <div key={i} className="mt-2 text-[13px]">
      <div className="flex justify-between gap-3"><span className="truncate">{j.name}</span><span>{j.percent < 100 ? `${j.percent}%` : "Optimising…"}</span></div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#ebe3d7]" role="progressbar" aria-valuenow={j.percent} aria-valuemin={0} aria-valuemax={100} aria-label={j.name}>
        <div className="h-full bg-gold transition-[width]" style={{ width: `${j.percent}%` }} />
      </div>
    </div>
  ));
}

export const ACCEPT = "image/jpeg,image/png,image/webp,image/avif";

export function UploadButton({ label = "Upload images", multiple = true, busy, onFiles, className = "primary" }: { label?: string; multiple?: boolean; busy?: boolean; onFiles: (f: File[]) => void; className?: string }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" className={`a-btn ${className}`} disabled={busy} onClick={() => input.current?.click()}><Upload />{busy ? "Uploading…" : label}</button>
      <input
        ref={input} type="file" accept={ACCEPT} multiple={multiple} hidden aria-label={label}
        onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; if (files.length) onFiles(files); }}
      />
    </>
  );
}

/** Searchable grid with upload. Used by the library page and by every image field. */
export function MediaBrowser({ canUpload, onOpen, version = 0, selected }: { canUpload: boolean; onOpen: (a: Asset) => void; version?: number; selected?: string | null }) {
  const id = useId();
  const [query, setQuery] = useState({ q: "", category: "", sort: "order", page: 0 });
  const [result, setResult] = useState<{ items: Asset[]; total: number; pages: number; categories: string[] } | null>(null);
  const [error, setError] = useState("");
  const [stamp, setStamp] = useState(0);
  const [over, setOver] = useState(false);
  const { upload, jobs, busy } = useUpload(() => { setQuery((q) => ({ ...q, page: 0 })); setStamp((s) => s + 1); });

  useEffect(() => {
    let current = true;
    const timer = setTimeout(async () => {
      const r = await listMedia(query).catch(() => ({ ok: false as const, message: "No connection to the server.", data: undefined }));
      if (!current) return;
      setError(r.ok ? "" : (r.message ?? "The library could not be loaded."));
      if (r.data) setResult(r.data);
    }, query.q ? 250 : 0);
    return () => { current = false; clearTimeout(timer); };
  }, [query, stamp, version]);

  const set = (patch: Partial<typeof query>) => setQuery((q) => ({ ...q, page: 0, ...patch }));
  const fields: Record<string, string> = query.category ? { category: query.category } : {};

  return (
    <div
      onDragOver={(e) => { if (canUpload && e.dataTransfer.types.includes("Files")) { e.preventDefault(); setOver(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }}
      onDrop={(e) => { if (!canUpload) return; e.preventDefault(); setOver(false); const f = [...e.dataTransfer.files]; if (f.length) upload(f, fields); }}
      className={over ? "rounded-lg outline-2 outline-offset-4 outline-gold outline-dashed" : ""}
    >
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-44 flex-1">
          <label className="sr-only" htmlFor={`${id}q`}>Search images</label>
          <input id={`${id}q`} type="search" className="a-input" placeholder="Search title, alt text or description" value={query.q} onChange={(e) => set({ q: e.target.value })} />
        </div>
        <select aria-label="Category" className="a-input !w-auto" value={query.category} onChange={(e) => set({ category: e.target.value })}>
          <option value="">All categories</option>
          {result?.categories.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select aria-label="Sort" className="a-input !w-auto" value={query.sort} onChange={(e) => set({ sort: e.target.value })}>
          <option value="order">Display order</option>
          <option value="name">Name</option>
          <option value="size">Largest file</option>
        </select>
        {canUpload && <UploadButton busy={busy} onFiles={(f) => upload(f, fields)} />}
      </div>
      {canUpload && <p className="a-help">JPG, PNG, WebP or AVIF up to 15 MB. Drop files anywhere here. Images are resized and converted automatically.</p>}
      <UploadProgress jobs={jobs} />
      {error && <p role="alert" className="a-error">{error} <button type="button" className="underline" onClick={() => setStamp((s) => s + 1)}>Try again</button></p>}

      <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
        {!result && !error && Array.from({ length: 10 }, (_, i) => <div key={i} className="a-skeleton aspect-[4/4]" />)}
        {result?.items.map((a) => (
          <button
            type="button" key={a.id} data-media={a.id} onClick={() => onOpen(a)} aria-pressed={selected === undefined ? undefined : selected === a.id}
            className={`group overflow-hidden rounded-lg border bg-white text-left hover:border-gold ${selected === a.id ? "border-gold ring-2 ring-gold" : "border-[#e6ddd0]"}`}
          >
            <span className="a-checker block aspect-[4/3]"><img src={thumb(a, 256)} alt={a.alt} loading="lazy" className="size-full object-contain" /></span>
            <span className="block px-2.5 py-2">
              <span className="block truncate text-[13px] font-semibold">{a.title}</span>
              <span className="block text-xs text-muted">{a.width} × {a.height} · {fileSize(a.sizeBytes)}</span>
              {!a.alt && <span className="block text-xs font-medium text-[#8a5a0a]">No alt text</span>}
            </span>
          </button>
        ))}
      </div>
      {result && !result.items.length && (
        <p className="rounded-lg border border-dashed border-[#d8cdbd] px-5 py-10 text-center text-muted">
          {query.q || query.category ? "No images match this search." : "The library is empty. Upload the first image."}
        </p>
      )}
      {result && result.pages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3">
          <button type="button" className="a-btn small" disabled={!query.page} onClick={() => set({ page: query.page - 1 })}>Previous</button>
          <span className="text-muted">Page {query.page + 1} of {result.pages}</span>
          <button type="button" className="a-btn small" disabled={query.page + 1 >= result.pages} onClick={() => set({ page: query.page + 1 })}>Next</button>
        </div>
      )}
    </div>
  );
}

export function MediaPicker({ title, canUpload, selected, onPick, onClose }: { title: string; canUpload: boolean; selected?: string | null; onPick: (a: Asset) => void; onClose: () => void }) {
  const pick = useCallback((a: Asset) => { onPick(a); onClose(); }, [onPick, onClose]);
  return (
    <Dialog title={title} width={980} onClose={onClose}>
      <MediaBrowser canUpload={canUpload} selected={selected ?? null} onOpen={pick} />
    </Dialog>
  );
}
