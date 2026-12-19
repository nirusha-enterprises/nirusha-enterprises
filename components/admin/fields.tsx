"use client";

/* eslint-disable @next/next/no-img-element -- see media.tsx */
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { useState } from "react";
import { Icon } from "@/components/shared/icon";
import type { Field } from "@/lib/content/collections";
import { ICON_NAMES } from "@/lib/content/icons";
import { MediaPicker, thumb, type Asset } from "./media";
import { RichEditor } from "./rich-editor";

export type FieldContext = {
  media: Record<string, Asset>;
  addMedia: (a: Asset) => void;
  relations: Record<string, { value: string; label: string }[]>;
  canUpload: boolean;
  isNew: boolean;
};

type Props = { field: Field; value: unknown; error?: string; onChange: (v: unknown) => void; ctx: FieldContext };

const pad = (n: number) => String(n).padStart(2, "0");
/** ISO (UTC) -> value for <input type="datetime-local"> in the administrator's own time zone */
const toLocal = (iso: unknown) => {
  if (!iso) return "";
  const d = new Date(iso as string);
  return Number.isNaN(d.getTime()) ? "" : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export function FieldInput({ field: f, value, error, onChange, ctx }: Props) {
  const id = `f-${f.name}`;
  const described = [f.help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  const common = { id, name: f.name, "aria-invalid": !!error || undefined, "aria-describedby": described };
  const locked = f.locked && !ctx.isNew;
  const text = String(value ?? "");

  if (f.type === "boolean")
    return (
      <div className="flex items-start gap-3">
        <input type="checkbox" role="switch" className="a-switch mt-px" checked={!!value} onChange={(e) => onChange(e.target.checked)} {...common} />
        <div><label htmlFor={id} className="font-semibold">{f.label}</label><Notes id={id} help={f.help} error={error} /></div>
      </div>
    );

  let control: React.ReactNode;
  switch (f.type) {
    case "textarea":
      control = <textarea className="a-input" maxLength={f.max} value={text} onChange={(e) => onChange(e.target.value)} {...common} />;
      break;
    case "richtext":
      control = <RichEditor label={f.label} value={text} onChange={onChange} invalid={!!error} />;
      break;
    case "number":
      control = <input type="number" className="a-input !w-32" min={f.min} max={f.max} value={text} onChange={(e) => onChange(e.target.value)} {...common} />;
      break;
    case "datetime":
      control = <input type="datetime-local" suppressHydrationWarning className="a-input !w-auto" value={toLocal(value)} onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : null)} {...common} />;
      break;
    case "select":
      control = (
        <select className="a-input" disabled={locked} value={text} onChange={(e) => onChange(e.target.value)} {...common}>
          {f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
      break;
    case "relation":
      control = (
        <select className="a-input" value={text} onChange={(e) => onChange(e.target.value || null)} {...common}>
          <option value="">None</option>
          {ctx.relations[f.name]?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
      break;
    case "icon":
      control = (
        <div role="radiogroup" aria-label={f.label} className="flex flex-wrap gap-1.5">
          {ICON_NAMES.map((n) => (
            <button type="button" key={n} role="radio" aria-checked={value === n} aria-label={n.replace(/-/g, " ")} title={n.replace(/-/g, " ")} onClick={() => onChange(n)}
              className={`grid size-11 place-items-center rounded-lg border ${value === n ? "border-gold bg-[#f8edd8] text-gold-deep" : "border-[#e6ddd0] hover:border-[#c4b59f]"}`}
            ><Icon name={n} className="size-5" /></button>
          ))}
        </div>
      );
      break;
    case "image":
      control = <ImageField label={f.label} value={value as string | null} onChange={onChange} ctx={ctx} />;
      break;
    case "gallery":
      control = <GalleryField label={f.label} value={value as string[]} onChange={onChange} ctx={ctx} />;
      break;
    case "list":
      control = (
        <Rows<string> items={value as string[]} blank="" noun="feature" onChange={onChange}
          render={(item, set, n) => <input className="a-input" maxLength={200} aria-label={`${f.label} ${n}`} value={item} onChange={(e) => set(e.target.value)} />} />
      );
      break;
    case "specs":
      control = (
        <Rows<{ label: string; value: string }> items={value as { label: string; value: string }[]} blank={{ label: "", value: "" }} noun="specification" onChange={onChange}
          render={(item, set, n) => (
            <div className="grid flex-1 gap-2 sm:grid-cols-2">
              <input className="a-input" maxLength={80} placeholder="Name, e.g. Sheet size" aria-label={`Specification ${n} name`} value={item.label} onChange={(e) => set({ ...item, label: e.target.value })} />
              <input className="a-input" maxLength={200} placeholder="Value" aria-label={`Specification ${n} value`} value={item.value} onChange={(e) => set({ ...item, value: e.target.value })} />
            </div>
          )} />
      );
      break;
    default:
      control = (
        <input
          type={f.type === "email" ? "email" : "text"} className="a-input" readOnly={locked} maxLength={f.max ?? 500} value={text}
          placeholder={f.type === "url" ? "/page or https://…" : undefined} spellCheck={f.type === "text"} onChange={(e) => onChange(e.target.value)} {...common}
        />
      );
  }
  const grouped = ["icon", "image", "gallery", "list", "specs", "richtext"].includes(f.type);
  const Label = grouped ? "span" : "label";
  return (
    <div data-field={f.name}>
      <Label className="a-label" {...(grouped ? {} : { htmlFor: id })}>{f.label}{f.required && <span className="text-[#a3261b]" aria-hidden> *</span>}</Label>
      {control}
      <Notes id={id} help={f.help} error={error} />
    </div>
  );
}

function Notes({ id, help, error }: { id: string; help?: string; error?: string }) {
  return (
    <>
      {help && <p id={`${id}-help`} className="a-help">{help}</p>}
      {error && <p id={`${id}-error`} role="alert" className="a-error">{error}</p>}
    </>
  );
}

function ImageField({ label, value, onChange, ctx }: { label: string; value: string | null; onChange: (v: unknown) => void; ctx: FieldContext }) {
  const [open, setOpen] = useState(false);
  const asset = value ? ctx.media[value] : null;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="a-checker grid h-20 w-32 shrink-0 place-items-center overflow-hidden rounded-lg border border-[#e6ddd0]">
        {asset ? <img src={thumb(asset, 256)} alt={asset.alt} className="size-full object-contain" /> : <span className="rounded bg-white px-2 text-xs text-muted">No image</span>}
      </div>
      <div className="min-w-0">
        {asset && <p className="max-w-64 truncate text-[13px]">{asset.title} <span className="text-muted">({asset.width} × {asset.height})</span></p>}
        <div className="mt-1 flex gap-1.5">
          <button type="button" className="a-btn small" aria-label={`${asset ? "Change" : "Choose"} ${label}`} onClick={() => setOpen(true)}>{asset ? "Change" : "Choose image"}</button>
          {asset && <button type="button" className="a-btn small ghost" aria-label={`Remove ${label}`} onClick={() => onChange(null)}>Remove</button>}
        </div>
      </div>
      {open && <MediaPicker title={label} canUpload={ctx.canUpload} selected={value} onClose={() => setOpen(false)} onPick={(a) => { ctx.addMedia(a); onChange(a.id); }} />}
    </div>
  );
}

const swap = <T,>(list: T[], a: number, b: number) => {
  const copy = [...list];
  [copy[a], copy[b]] = [copy[b], copy[a]];
  return copy;
};

function GalleryField({ label, value, onChange, ctx }: { label: string; value: string[]; onChange: (v: unknown) => void; ctx: FieldContext }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-wrap gap-3">
      {value.map((id, i) => {
        const a = ctx.media[id];
        return (
          <div key={id} className="w-32 overflow-hidden rounded-lg border border-[#e6ddd0]">
            <div className="a-checker h-24">{a && <img src={thumb(a, 256)} alt={a.alt} className="size-full object-contain" />}</div>
            <div className="flex justify-between">
              <button type="button" className="a-btn icon ghost" aria-label={`Move image ${i + 1} earlier`} disabled={!i} onClick={() => onChange(swap(value, i, i - 1))}><ArrowUp className="-rotate-90" /></button>
              <button type="button" className="a-btn icon ghost" aria-label={`Move image ${i + 1} later`} disabled={i === value.length - 1} onClick={() => onChange(swap(value, i, i + 1))}><ArrowDown className="-rotate-90" /></button>
              <button type="button" className="a-btn icon ghost" aria-label={`Remove image ${i + 1}`} onClick={() => onChange(value.filter((x) => x !== id))}><X /></button>
            </div>
          </div>
        );
      })}
      <button type="button" className="a-btn h-[132px] w-32 flex-col border-dashed" disabled={value.length >= 20} onClick={() => setOpen(true)}><Plus />Add image</button>
      {open && <MediaPicker title={label} canUpload={ctx.canUpload} onClose={() => setOpen(false)} onPick={(a) => { ctx.addMedia(a); if (!value.includes(a.id)) onChange([...value, a.id]); }} />}
    </div>
  );
}

function Rows<T>({ items, blank, noun, render, onChange }: { items: T[]; blank: T; noun: string; render: (item: T, set: (v: T) => void, n: number) => React.ReactNode; onChange: (v: T[]) => void }) {
  return (
    <div className="space-y-2">
      {items.map((item, i) => (
        <div key={i} className="flex items-center gap-1">
          {render(item, (v) => onChange(items.map((x, n) => (n === i ? v : x))), i + 1)}
          <button type="button" className="a-btn icon ghost" aria-label={`Move ${noun} ${i + 1} up`} disabled={!i} onClick={() => onChange(swap(items, i, i - 1))}><ArrowUp /></button>
          <button type="button" className="a-btn icon ghost" aria-label={`Remove ${noun} ${i + 1}`} onClick={() => onChange(items.filter((_, n) => n !== i))}><X /></button>
        </div>
      ))}
      <button type="button" className="a-btn small" onClick={() => onChange([...items, blank])}><Plus />Add {noun}</button>
    </div>
  );
}
