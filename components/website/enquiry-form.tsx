"use client";

import { ArrowRight, CircleCheck, LoaderCircle } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";
import { sendEnquiry, type FormState } from "@/app/(website)/actions";

type Props = { products: string[]; interest?: string; success: string };

export function EnquiryForm({ products, interest, success }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(sendEnquiry, {});
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.errors) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  if (state.ok)
    return (
      <div role="status" className="rounded-xl border border-[#d9c7a8] bg-white p-8 text-center">
        <CircleCheck aria-hidden className="mx-auto size-11 text-gold-deep" strokeWidth={1.4} />
        <p className="serif mt-3 text-2xl">Thank you</p>
        <p className="mt-2 whitespace-pre-line text-muted">{success}</p>
      </div>
    );

  const field = (name: string, label: string, props: React.ComponentProps<"input"> = {}) => (
    <div className="field">
      <label htmlFor={`f-${name}`}>{label}{props.required && <span aria-hidden className="text-[#a5321f]"> *</span>}</label>
      <input id={`f-${name}`} name={name} defaultValue={state.values?.[name]} aria-invalid={Boolean(state.errors?.[name])} aria-describedby={`e-${name}`} {...props} />
      <p id={`e-${name}`} className="err empty:hidden">{state.errors?.[name]}</p>
    </div>
  );

  return (
    <form ref={form} action={action} noValidate className="grid gap-5 rounded-xl border border-[#e5d8c6] bg-[#fffdfa] p-6 shadow-[var(--shadow-card)] sm:grid-cols-2 sm:p-8">
      {field("name", "Name", { required: true, autoComplete: "name" })}
      {field("company", "Company name", { autoComplete: "organization" })}
      {field("email", "Email", { required: true, type: "email", autoComplete: "email" })}
      {field("phone", "Phone", { type: "tel", autoComplete: "tel" })}
      <div className="field">
        <label htmlFor="f-productInterest">Product interest</label>
        <select id="f-productInterest" name="productInterest" key={state.values?.productInterest} defaultValue={state.values?.productInterest ?? interest ?? ""}>
          <option value="">Select a product</option>
          {products.map((p) => <option key={p}>{p}</option>)}
          <option>Several products</option>
        </select>
      </div>
      {field("quantity", "Quantity", { placeholder: "e.g. per month" })}
      <div className="field sm:col-span-2">
        <label htmlFor="f-message">Message<span aria-hidden className="text-[#a5321f]"> *</span></label>
        <textarea id="f-message" name="message" rows={5} required defaultValue={state.values?.message} aria-invalid={Boolean(state.errors?.message)} aria-describedby="e-message" />
        <p id="e-message" className="err empty:hidden">{state.errors?.message}</p>
      </div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" />
      <div className="sm:col-span-2">
        {state.error && <p role="alert" className="mb-4 rounded-lg bg-[#fbe9e4] px-4 py-3 text-sm text-[#8a2716]">{state.error}</p>}
        <button type="submit" className="btn btn-gold btn-md" disabled={pending}>
          {pending ? <>Sending <LoaderCircle aria-hidden className="animate-spin" /></> : <>Send enquiry <ArrowRight aria-hidden /></>}
        </button>
      </div>
    </form>
  );
}
