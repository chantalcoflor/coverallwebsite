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
import { BUSINESS_TYPES, dealerSchema } from "@/lib/forms/schemas";

import { submitDealer } from "../_actions/leads";

export function DealerForm() {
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
      <SuccessPanel reference={status.reference} title="Application received">
        Thank you for your interest in carrying COVERALL. Our sales team will review your
        application and contact you.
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
        <legend className="text-lg font-bold text-ink-950">Business</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            form={form}
            name="businessName"
            label="Business name"
            required
            autoComplete="organization"
          />
          <SelectField
            form={form}
            name="businessType"
            label="Business type"
            required
            options={BUSINESS_TYPES}
          />
        </div>
        <TextField
          form={form}
          name="businessAddress"
          label="Business address"
          required
          autoComplete="street-address"
        />
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField form={form} name="tin" label="TIN" />
          <TextField
            form={form}
            name="yearsInBusiness"
            label="Years in business"
            type="number"
            min={0}
          />
          <TextField
            form={form}
            name="estMonthlyVolume"
            label="Est. monthly volume"
            placeholder="e.g. 50 gallons"
          />
        </div>
        <TextField
          form={form}
          name="areasCovered"
          label="Areas you serve"
          placeholder="e.g. Cavite, Batangas, Laguna"
        />
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="text-lg font-bold text-ink-950">Contact person</legend>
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
        <TextAreaField form={form} name="message" label="Anything else?" rows={4} />
      </fieldset>

      <div className="space-y-5 border-t border-sand-100 pt-6">
        <ConsentField form={form} />
        <Turnstile />
        <SubmitRow
          pending={form.formState.isSubmitting}
          status={status}
          label="Submit application"
        />
      </div>
    </form>
  );
}
