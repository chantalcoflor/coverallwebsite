"use client";

import {
  ConsentField,
  Honeypot,
  SelectField,
  SubmitRow,
  SuccessPanel,
  TextAreaField,
  TextField,
  Turnstile,
  useLeadForm,
} from "@/components/forms/form-kit";
import { AGENT_TYPES, dealerSchema } from "@/lib/forms/schemas";

import { submitDealer } from "../_actions/leads";

export function AgentForm() {
  const { form, status, onSubmit, formRef } = useLeadForm({
    schema: dealerSchema,
    action: submitDealer,
    defaultValues: {
      name: "",
      company: "",
      email: "",
      phone: "",
      businessName: "",
      businessType: undefined,
      businessAddress: "",
      tin: "",
      yearsInBusiness: "",
      areasCovered: "",
      estMonthlyVolume: "",
      message: "",
    },
  });

  if (status.state === "done") {
    return (
      <SuccessPanel reference={status.reference} title="Welcome aboard — application received">
        Thank you for joining the COVERALL Agent Program. Our team will call you to walk you through
        how referrals and commissions work.
      </SuccessPanel>
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      noValidate
      className="relative space-y-8 rounded-3xl border border-sand-200 bg-white p-6 shadow-soft sm:p-10"
    >
      <Honeypot />
      <fieldset className="space-y-5">
        <legend className="text-lg font-bold text-ink-950">About you</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField
            form={form}
            name="businessType"
            label="You are a…"
            required
            options={AGENT_TYPES}
          />
          <TextField
            form={form}
            name="businessName"
            label="Company / business name"
            placeholder="Leave blank if you're applying on your own"
            autoComplete="organization"
          />
        </div>
        <TextField
          form={form}
          name="businessAddress"
          label="City / town you're based in"
          placeholder="e.g. Naic, Cavite"
          required
          autoComplete="address-level2"
        />
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField form={form} name="tin" label="TIN" />
          <TextField
            form={form}
            name="yearsInBusiness"
            label="Years of experience"
            type="number"
            min={0}
          />
          <TextField
            form={form}
            name="estMonthlyVolume"
            label="Projects you could refer a month"
            placeholder="e.g. 2–3 roofs"
          />
        </div>
        <TextField
          form={form}
          name="areasCovered"
          label="Areas you cover"
          placeholder="e.g. Cavite, Batangas, Laguna"
        />
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="text-lg font-bold text-ink-950">How we reach you</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField form={form} name="name" label="Full name" required autoComplete="name" />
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
            className="sm:col-span-2"
          />
        </div>
        <TextAreaField
          form={form}
          name="message"
          label="Any projects you already have in mind?"
          rows={4}
        />
      </fieldset>

      <div className="space-y-5 border-t border-sand-100 pt-6">
        <ConsentField form={form} />
        <Turnstile />
        <SubmitRow pending={form.formState.isSubmitting} status={status} label="Become an Agent" />
      </div>
    </form>
  );
}
