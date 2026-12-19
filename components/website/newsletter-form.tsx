"use client";

import { ArrowRight, Check, LoaderCircle } from "lucide-react";
import { useActionState, useState } from "react";
import { subscribe, type FormState } from "@/app/(website)/actions";

export function NewsletterForm({ placeholder, consent, success }: { placeholder: string; consent: string; success: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(subscribe, {});
  const [touched, setTouched] = useState(false);
  const error = state.errors?.email ?? state.error;
  return (
    <form action={action} noValidate>
      <input
        type="email"
        name="email"
        required
        autoComplete="email"
        placeholder={placeholder}
        aria-labelledby="newsletter-heading"
        aria-invalid={Boolean(error)}
        aria-describedby="newsletter-msg"
        defaultValue={state.values?.email}
        onFocus={() => setTouched(true)}
      />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" />
      <button type="submit" className="round-btn go" aria-label="Subscribe" disabled={pending}>
        {pending ? <LoaderCircle aria-hidden className="animate-spin" /> : state.ok ? <Check aria-hidden /> : <ArrowRight aria-hidden />}
      </button>
      <p id="newsletter-msg" className="msg" aria-live="polite">
        {error ? <span className="text-[#ffb9a8]">{error}</span> : state.ok ? success : touched ? consent : ""}
      </p>
    </form>
  );
}
