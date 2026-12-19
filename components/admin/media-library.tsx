"use client";

/* eslint-disable @next/next/no-img-element -- see media.tsx */
import { Crop, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cropMedia, deleteMedia, getMediaByIds, getMediaUsage, updateMedia } from "@/app/admin/actions";
import { fileSize, MediaBrowser, MediaPicker, mediaUrl, thumb, UploadButton, UploadProgress, useUpload, type Asset } from "./media";
import { Dialog, useAction, useUi, When } from "./ui";

export function MediaLibrary({ canManage, openId }: { canManage: boolean; openId: string | null }) {
  const [open, setOpen] = useState<Asset | null>(null);
  const [version, setVersion] = useState(0);
  const changed = () => setVersion((v) => v + 1);

  useEffect(() => {
    if (openId) getMediaByIds([openId]).then((r) => r.data?.[0] && setOpen(r.data[0]));
  }, [openId]);

  return (
    <>
      <MediaBrowser canUpload={canManage} onOpen={setOpen} version={version} />
      {open && (
        <MediaDetails
          key={`${open.id}${open.storageKey}`}
          asset={open}
          canManage={canManage}
          onClose={() => setOpen(null)}
          onChange={(a) => { changed(); setOpen(a); }}
        />
      )}
    </>
  );
}

type Area = { x: number; y: number; width: number; height: number };
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const RATIOS: [string, number | null][] = [["Free", null], ["Square 1:1", 1], ["Card 12:5", 2.4], ["Photo 4:3", 4 / 3], ["Banner 16:9", 16 / 9], ["Portrait 3:4", 0.75]];

function MediaDetails({ asset, canManage, onClose, onChange }: { asset: Asset; canManage: boolean; onClose: () => void; onChange: (a: Asset | null) => void }) {
  const { pending, run } = useAction();
  const { confirm } = useUi();
  const [form, setForm] = useState({
    title: asset.title, alt: asset.alt, description: asset.description, category: asset.category,
    focalX: asset.focalX, focalY: asset.focalY, sortOrder: asset.sortOrder, mobileVariantId: asset.mobileVariantId,
  });
  const [usage, setUsage] = useState<{ label: string; title: string; href: string }[] | null>(null);
  const [variant, setVariant] = useState<Asset | null>(null);
  const [picking, setPicking] = useState(false);
  const [crop, setCrop] = useState<Area | null>(null);
  const [cropping, setCropping] = useState(false);
  const [ratio, setRatio] = useState<number | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const { upload, jobs, busy } = useUpload(([a]) => onChange(a));
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  useEffect(() => {
    if (canManage) getMediaUsage(asset.id).then((r) => setUsage(r.data ?? []));
    if (asset.mobileVariantId) getMediaByIds([asset.mobileVariantId]).then((r) => setVariant(r.data?.[0] ?? null));
  }, [asset.id, asset.mobileVariantId, canManage]);

  const point = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: clamp((e.clientX - r.left) / r.width), y: clamp((e.clientY - r.top) / r.height) };
  };
  const drag = (p: { x: number; y: number }) => {
    const s = start.current;
    if (!s) return;
    let width = Math.abs(p.x - s.x);
    let height = Math.abs(p.y - s.y);
    if (ratio) {
      // Fractions of the image, so the ratio has to account for the image's own shape
      const k = ratio * (asset.height / asset.width);
      height = width / k;
      const room = p.y >= s.y ? 1 - s.y : s.y;
      if (height > room) { height = room; width = height * k; }
    }
    setCrop({ x: p.x >= s.x ? s.x : s.x - width, y: p.y >= s.y ? s.y : s.y - height, width, height });
  };
  const usable = crop && crop.width * asset.width >= 16 && crop.height * asset.height >= 16;

  const remove = async () => {
    if (await confirm({ title: "Delete this image?", body: `“${asset.title}” will be deleted from the library and from storage. This cannot be undone.`, action: "Delete image", danger: true }))
      run(() => deleteMedia(asset.id), { done: () => { onChange(null); } });
  };

  return (
    <Dialog
      title={asset.title}
      width={1000}
      onClose={onClose}
      footer={canManage && (
        <>
          <button type="button" className="a-btn danger mr-auto" disabled={pending || !usage || usage.length > 0} title={usage?.length ? "Still in use" : undefined} onClick={remove}><Trash2 />Delete</button>
          <button type="button" className="a-btn primary" disabled={pending} onClick={() => run(() => updateMedia(asset.id, form), { done: () => onChange({ ...asset, ...form }) })}>{pending ? "Saving…" : "Save details"}</button>
        </>
      )}
    >
      <div className="grid gap-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div>
          <div className="a-checker grid place-items-center rounded-lg p-2">
            <div
              className={`relative touch-none select-none ${canManage ? "cursor-crosshair" : ""}`}
              data-testid="image-stage"
              onPointerDown={(e) => {
                if (!canManage) return;
                const p = point(e);
                if (!cropping) return set({ focalX: Math.round(p.x * 100), focalY: Math.round(p.y * 100) });
                e.currentTarget.setPointerCapture(e.pointerId);
                start.current = p;
                setCrop(null);
              }}
              onPointerMove={(e) => start.current && drag(point(e))}
              onPointerUp={() => { start.current = null; }}
            >
              <img src={thumb(asset, 1280)} alt={asset.alt} draggable={false} className="block max-h-[46vh] w-auto max-w-full" />
              {!cropping && (
                <span className="pointer-events-none absolute size-7 -translate-1/2 rounded-full border-2 border-white bg-gold/50 shadow-[0_0_0_1px_rgb(0_0_0/0.5)]" style={{ left: `${form.focalX}%`, top: `${form.focalY}%` }} />
              )}
              {cropping && crop && (
                <span className="pointer-events-none absolute border-2 border-white shadow-[0_0_0_9999px_rgb(0_0_0/0.5)] [clip-path:inset(-9999px)]" style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.width * 100}%`, height: `${crop.height * 100}%` }} />
              )}
            </div>
          </div>
          {canManage && (
            <>
              <p className="a-help">
                {cropping ? "Drag over the image to select the part to keep." : "Click the image to set the focal point: the part that stays visible when the image is cropped to fit a space."}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {cropping ? (
                  <>
                    <select aria-label="Shape" className="a-input !w-auto" value={String(ratio)} onChange={(e) => { setRatio(e.target.value === "null" ? null : Number(e.target.value)); setCrop(null); }}>
                      {RATIOS.map(([l, v]) => <option key={l} value={String(v)}>{l}</option>)}
                    </select>
                    <button type="button" className="a-btn primary" disabled={!usable || pending}
                      onClick={() => run(() => cropMedia(asset.id, crop), { done: async (d) => { const r = d && (await getMediaByIds([d.id])); onChange(r?.data?.[0] ?? null); } })}
                    >Save cropped copy</button>
                    <button type="button" className="a-btn" onClick={() => { setCropping(false); setCrop(null); }}>Cancel</button>
                    {usable && <span className="text-muted">{Math.round(crop.width * asset.width)} × {Math.round(crop.height * asset.height)} px</span>}
                  </>
                ) : (
                  <>
                    <button type="button" className="a-btn" onClick={() => setCropping(true)}><Crop />Crop</button>
                    <UploadButton label="Replace file" multiple={false} busy={busy} className="" onFiles={(f) => upload(f, { replace: asset.id })} />
                    <a className="a-btn ghost" href={mediaUrl(asset)} target="_blank" rel="noopener">Open original</a>
                  </>
                )}
              </div>
              <UploadProgress jobs={jobs} />
            </>
          )}
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[13px]">
            <dt className="text-muted">Dimensions</dt><dd>{asset.width} × {asset.height} px</dd>
            <dt className="text-muted">File</dt><dd>{fileSize(asset.sizeBytes)}, {asset.mimeType.replace("image/", "").toUpperCase()} (sent to visitors as AVIF or WebP)</dd>
            <dt className="text-muted">Added</dt><dd><When value={asset.createdAt} /></dd>
          </dl>
        </div>

        <fieldset disabled={!canManage || pending} className="space-y-4">
          <div><label className="a-label" htmlFor="m-title">Title</label><input id="m-title" className="a-input" maxLength={120} value={form.title} onChange={(e) => set({ title: e.target.value })} /></div>
          <div>
            <label className="a-label" htmlFor="m-alt">Alt text</label>
            <input id="m-alt" className="a-input" maxLength={250} value={form.alt} onChange={(e) => set({ alt: e.target.value })} />
            <p className="a-help">Describes the image for screen readers and search engines. Leave empty for pure decoration.</p>
          </div>
          <div><label className="a-label" htmlFor="m-desc">Description</label><textarea id="m-desc" className="a-input" maxLength={1000} value={form.description} onChange={(e) => set({ description: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="a-label" htmlFor="m-cat">Category</label><input id="m-cat" className="a-input" maxLength={40} value={form.category} onChange={(e) => set({ category: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-") })} /></div>
            <div><label className="a-label" htmlFor="m-order">Display order</label><input id="m-order" type="number" min={0} className="a-input" value={form.sortOrder} onChange={(e) => set({ sortOrder: Number(e.target.value) })} /></div>
          </div>
          <div>
            <span className="a-label">Mobile version</span>
            <div className="flex items-center gap-3">
              {variant && <img src={thumb(variant, 256)} alt="" className="a-checker size-14 rounded object-contain" />}
              <button type="button" className="a-btn small" onClick={() => setPicking(true)}>{variant ? "Change" : "Choose image"}</button>
              {variant && <button type="button" className="a-btn small ghost" onClick={() => { setVariant(null); set({ mobileVariantId: null }); }}>Remove</button>}
            </div>
            <p className="a-help">Optional. Shown instead of this image on phones.</p>
          </div>
          {canManage && (
            <div>
              <span className="a-label">Used in</span>
              {!usage ? <p className="text-muted">Checking…</p> : usage.length ? (
                <ul className="space-y-1">{usage.map((u, i) => <li key={i}><Link className="underline" href={u.href}>{u.label}: {u.title}</Link></li>)}</ul>
              ) : <p className="text-muted">Not used anywhere. It can be deleted safely.</p>}
            </div>
          )}
        </fieldset>
      </div>
      {picking && <MediaPicker title="Choose the mobile version" canUpload={canManage} selected={form.mobileVariantId} onClose={() => setPicking(false)} onPick={(a) => { setVariant(a); set({ mobileVariantId: a.id }); }} />}
    </Dialog>
  );
}
