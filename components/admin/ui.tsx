"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, useTransition } from "react";
import type { ActionResult } from "@/app/admin/actions";

// --- Dialog ---------------------------------------------------------------

/** Native modal dialog: focus trap, Escape and inert background come from the browser. */
export function Dialog({ title, onClose, width = 520, children, footer }: { title: string; onClose: () => void; width?: number | string; children: React.ReactNode; footer?: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className="a-dialog"
      style={{ width }}
      aria-label={title}
      onCancel={(e) => { if (e.target === e.currentTarget) { e.preventDefault(); onClose(); } }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="flex items-center justify-between gap-4 border-b border-[#e6ddd0] py-2.5 pr-2.5 pl-5">
        <h2>{title}</h2>
        <button type="button" className="a-btn icon ghost" onClick={onClose} aria-label="Close"><X /></button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
      {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-[#e6ddd0] px-5 py-3">{footer}</div>}
    </dialog>
  );
}

// --- Toasts and confirmation ------------------------------------------------

type Toast = { id: number; ok: boolean; message: string };
type Question = { title: string; body: string; action: string; danger?: boolean };
type Ui = { toast: (message: string, ok?: boolean) => void; confirm: (q: Question) => Promise<boolean> };

const UiContext = createContext<Ui | null>(null);
export function useUi() {
  const ui = useContext(UiContext);
  if (!ui) throw new Error("useUi needs <UiProvider>");
  return ui;
}

export function UiProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [question, setQuestion] = useState<(Question & { answer: (v: boolean) => void }) | null>(null);
  const next = useRef(1);

  const toast = useCallback((message: string, ok = true) => {
    const id = next.current++;
    setToasts((t) => [...t.slice(-2), { id, ok, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), ok ? 4500 : 9000);
  }, []);
  const confirm = useCallback((q: Question) => new Promise<boolean>((answer) => setQuestion({ ...q, answer })), []);
  const close = (v: boolean) => { question?.answer(v); setQuestion(null); };

  return (
    <UiContext value={{ toast, confirm }}>
      {children}
      <ToastList toasts={toasts} />
      {question && (
        <Dialog
          title={question.title}
          width={440}
          onClose={() => close(false)}
          footer={<>
            <button type="button" className="a-btn" onClick={() => close(false)}>Cancel</button>
            <button type="button" className={`a-btn primary ${question.danger ? "danger" : ""}`} onClick={() => close(true)}>{question.action}</button>
          </>}
        >
          <p>{question.body}</p>
        </Dialog>
      )}
    </UiContext>
  );
}

/** A popover sits in the browser's top layer, so messages stay visible above open dialogs. */
function ToastList({ toasts }: { toasts: Toast[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el?.showPopover) return;
    if (el.matches(":popover-open")) el.hidePopover();
    if (toasts.length) el.showPopover();
  }, [toasts]);
  return (
    <div ref={ref} popover="manual" role="status" aria-live="polite" className="fixed inset-auto bottom-4 left-4 m-0 w-[min(380px,calc(100vw-32px))] space-y-2 overflow-visible border-0 bg-transparent p-0">
      {toasts.map((t) => (
        <div key={t.id} data-toast={t.ok ? "ok" : "error"} className={`rounded-lg px-4 py-3 font-medium text-white shadow-xl ${t.ok ? "bg-charcoal" : "bg-[#a3261b]"}`}>{t.message}</div>
      ))}
    </div>
  );
}

/** Runs a server action, shows its message and refreshes the page data. */
export function useAction() {
  const { toast } = useUi();
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = useCallback(
    <T,>(work: () => Promise<ActionResult<T>>, options: { done?: (data: T | undefined) => void; failed?: (r: ActionResult<T>) => void; refresh?: boolean } = {}) =>
      start(async () => {
        let result: ActionResult<T>;
        try {
          result = await work();
        } catch {
          result = { ok: false, message: "No connection to the server. Please try again." };
        }
        if (result.message) toast(result.message, result.ok);
        if (!result.ok) return options.failed?.(result);
        options.done?.(result.data);
        if (options.refresh !== false) router.refresh();
      }),
    [router, toast],
  );
  return { pending, run };
}

// --- Small pieces -----------------------------------------------------------

/** Server-rendered times would use the server's time zone, so the date is filled in on the client. */
export function When({ value, empty = "—" }: { value: string | Date | null; empty?: string }) {
  if (!value) return <>{empty}</>;
  const d = new Date(value);
  return (
    <time dateTime={d.toISOString()} suppressHydrationWarning>
      {d.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })}
    </time>
  );
}
