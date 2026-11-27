"use client";

import {
  ConsentField,
  Honeypot,
  SubmitRow,
  SuccessPanel,
  TextAreaField,
  TextField,
  Turnstile,
  useLeadForm,
} from "@/components/forms/form-kit";
import { contactSchema } from "@/lib/forms/schemas";

import { submitContact } from "../_actions/leads";

export function ContactForm() {
  const { form, status, onSubmit, formRef } = useLeadForm({
    schema: contactSchema,
    action: submitContact,
    defaultValues: { name: "", company: "", email: "", phone: "", subject: "", message: "" },
  });

  if (status.state === "done") {
    return (
      <SuccessPanel reference={status.reference} title="Message sent">
        Thank you. We usually reply within one business day.
      </SuccessPanel>
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      noValidate
      id="message"
      className="relative scroll-mt-28 space-y-5 rounded-3xl border border-sand-200 bg-white p-6 shadow-soft sm:p-10"
    >
      <Honeypot />
      <h2 className="text-lg font-bold text-ink-950">Send us a message</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField form={form} name="name" label="Full name" required autoComplete="name" />
        <TextField form={form} name="company" label="Company" autoComplete="organization" />
      </div>
      <fieldset className="rounded-2xl bg-sand-100/70 p-4 sm:p-5">
        <legend className="sr-only">How can we reach you?</legend>
        <p className="text-sm font-semibold text-ink-950">
          How can we reach you? <span className="text-orange-700">*</span>
        </p>
        <p className="mt-0.5 text-xs text-ink-700">
          Leave your email, mobile number, or both — we&apos;ll reply the way you prefer.
        </p>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <TextField
            form={form}
            name="email"
            label="Email"
            optionalNote={false}
            type="email"
            autoComplete="email"
          />
          <TextField
            form={form}
            name="phone"
            label="Mobile / phone"
            optionalNote={false}
            type="tel"
            autoComplete="tel"
            placeholder="0917 123 4567"
          />
        </div>
      </fieldset>
      <TextField form={form} name="subject" label="Subject" />
      <TextAreaField form={form} name="message" label="Message" required rows={6} />
      <ConsentField form={form} />
      <Turnstile />
      <SubmitRow pending={form.formState.isSubmitting} status={status} label="Send message" />
    </form>
  );
}
