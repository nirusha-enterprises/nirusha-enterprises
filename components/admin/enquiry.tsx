"use client";

import { useState } from "react";
import { addEnquiryNote, setEnquiryStatus } from "@/app/admin/actions";
import { ENQUIRY_STATUSES } from "@/lib/enquiries";
import { useAction } from "./ui";

export function EnquiryStatusSelect({ id, status }: { id: string; status: string }) {
  const { pending, run } = useAction();
  return (
    <label className="flex items-center gap-2 font-semibold">Status
      <select className="a-input !w-auto font-normal" value={status} disabled={pending} onChange={(e) => { const v = e.target.value; run(() => setEnquiryStatus(id, v)); }}>
        {ENQUIRY_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
      </select>
    </label>
  );
}

export function EnquiryNoteForm({ id }: { id: string }) {
  const { pending, run } = useAction();
  const [body, setBody] = useState("");
  return (
    <form className="mt-3" onSubmit={(e) => { e.preventDefault(); run(() => addEnquiryNote(id, body), { done: () => setBody("") }); }}>
      <label className="sr-only" htmlFor="note">New note</label>
      <textarea id="note" className="a-input" maxLength={4000} placeholder="Visible to the team only" value={body} onChange={(e) => setBody(e.target.value)} />
      <button className="a-btn primary mt-2" disabled={pending || !body.trim()}>Add note</button>
    </form>
  );
}
