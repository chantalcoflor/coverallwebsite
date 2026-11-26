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
      className="relative space-y-5 rounded-3xl border border-sand-200 bg-white p-6 shadow-soft sm:p-10"
    >
      <Honeypot />
      <h2 className="text-lg font-bold text-ink-950">Send us a message</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField form={form} name="name" label="Full name" required autoComplete="name" />
        <TextField form={form} name="company" label="Company" autoComplete="organization" />
        <TextField
          form={form}
          name="email"
          label="Email"
          required
          type="email"
          autoComplete="email"
        />
        <TextField
          form={form}
          name="phone"
          label="Mobile / phone"
          required
          type="tel"
          autoComplete="tel"
        />
      </div>
      <TextField form={form} name="subject" label="Subject" />
      <TextAreaField form={form} name="message" label="Message" required rows={6} />
      <ConsentField form={form} />
      <Turnstile />
      <SubmitRow pending={form.formState.isSubmitting} status={status} label="Send message" />
    </form>
  );
}
