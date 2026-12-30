"use client";

import { ArrowRight, CircleCheck, LoaderCircle } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";
import { sendEnquiry, type FormState } from "@/app/(website)/actions";
import { INTERESTS } from "@/lib/validation/forms";

type Props = { interest?: string; product?: string; success: string };

export function EnquiryForm({ interest, product, success }: Props) {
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
      {field("name", "Full Name", { required: true, autoComplete: "name" })}
      {field("company", "Company / Business Name", { autoComplete: "organization" })}
      {field("phone", "Phone Number", { type: "tel", autoComplete: "tel" })}
      {field("email", "Email Address", { required: true, type: "email", autoComplete: "email" })}
      {field("city", "City", { autoComplete: "address-level2" })}
      <div className="field">
        <label htmlFor="f-interest">I’m interested in:</label>
        <select id="f-interest" name="interest" key={state.values?.interest} defaultValue={state.values?.interest ?? interest ?? ""}>
          <option value="">Please select</option>
          {Object.values(INTERESTS).map((v) => <option key={v}>{v}</option>)}
        </select>
      </div>
      {/* Set when the visitor comes from a product page, so the enquiry says which product it is about. */}
      {product && (
        <p className="text-[15px] text-muted sm:col-span-2">Product: <strong className="text-charcoal">{product}</strong><input type="hidden" name="productInterest" value={product} /></p>
      )}
      <div className="field sm:col-span-2">
        <label htmlFor="f-message">Your Message<span aria-hidden className="text-[#a5321f]"> *</span></label>
        <textarea id="f-message" name="message" rows={5} required defaultValue={state.values?.message} aria-invalid={Boolean(state.errors?.message)} aria-describedby="e-message" />
        <p id="e-message" className="err empty:hidden">{state.errors?.message}</p>
      </div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" />
      <div className="sm:col-span-2">
        {state.error && <p role="alert" className="mb-4 rounded-lg bg-[#fbe9e4] px-4 py-3 text-sm text-[#8a2716]">{state.error}</p>}
        <button type="submit" className="btn btn-gold btn-md" disabled={pending}>
          {pending ? <>Sending <LoaderCircle aria-hidden className="animate-spin" /></> : <>SUBMIT ENQUIRY <ArrowRight aria-hidden /></>}
        </button>
      </div>
    </form>
  );
}
