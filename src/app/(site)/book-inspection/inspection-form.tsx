"use client";

import {
  ConsentField,
  FileField,
  Honeypot,
  SelectField,
  SubmitRow,
  SuccessPanel,
  TextAreaField,
  TextField,
  Turnstile,
  useLeadForm,
} from "@/components/forms/form-kit";
import { inspectionSchema, PROJECT_TYPES } from "@/lib/forms/schemas";

import { submitInspection } from "../_actions/leads";

export function InspectionForm() {
  const { form, files, setFiles, status, onSubmit, formRef } = useLeadForm({
    schema: inspectionSchema,
    action: submitInspection,
    defaultValues: {
      name: "",
      company: "",
      email: "",
      phone: "",
      projectAddress: "",
      projectType: undefined,
      approxAreaSqm: "",
      preferredDate: "",
      message: "",
    },
  });

  if (status.state === "done") {
    return (
      <SuccessPanel reference={status.reference} title="Inspection request received">
        Our team will call or email you within one business day to schedule the visit.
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
        <legend className="text-lg font-bold text-ink-950">Your details</legend>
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
            placeholder="0917 123 4567"
          />
        </div>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="text-lg font-bold text-ink-950">About the project</legend>
        <TextField
          form={form}
          name="projectAddress"
          label="Project address"
          required
          autoComplete="street-address"
          placeholder="Street, barangay, city, province"
        />
        <div className="grid gap-5 sm:grid-cols-3">
          <SelectField
            form={form}
            name="projectType"
            label="Type of work"
            required
            options={PROJECT_TYPES}
            className="sm:col-span-3"
          />
          <TextField
            form={form}
            name="approxAreaSqm"
            label="Approx. area (sqm)"
            type="number"
            inputMode="decimal"
            min={0}
          />
          <TextField
            form={form}
            name="preferredDate"
            label="Preferred date"
            type="date"
            className="sm:col-span-2"
          />
        </div>
        <TextAreaField
          form={form}
          name="message"
          label="Describe the problem"
          placeholder="e.g. Roof deck leaks during heavy rain near the drain; about 10 years old."
        />
        <FileField
          files={files}
          setFiles={setFiles}
          label="Photos of the area"
          hint="Photos help us prepare. JPG, PNG, WebP or PDF · up to 5 files, 5 MB each"
        />
      </fieldset>

      <div className="space-y-5 border-t border-sand-100 pt-6">
        <ConsentField form={form} />
        <Turnstile />
        <SubmitRow
          pending={form.formState.isSubmitting}
          status={status}
          label="Request free inspection"
        />
      </div>
    </form>
  );
}
