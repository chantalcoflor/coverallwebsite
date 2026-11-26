"use client";

import { Plus, Trash2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useFieldArray } from "react-hook-form";

import {
  ConsentField,
  FileField,
  Honeypot,
  SubmitRow,
  SuccessPanel,
  TextAreaField,
  TextField,
  Turnstile,
  useLeadForm,
} from "@/components/forms/form-kit";
import { quoteSchema } from "@/lib/forms/schemas";

import { submitQuote } from "../_actions/leads";

export interface QuoteProductOption {
  slug: string;
  label: string;
}

const OTHER = "__other__";

export function QuoteForm({ products }: { products: QuoteProductOption[] }) {
  const params = useSearchParams();
  const preset = products.find((p) => p.slug === params.get("product"));

  const { form, files, setFiles, status, onSubmit, formRef } = useLeadForm({
    schema: quoteSchema,
    action: submitQuote,
    defaultValues: {
      name: "",
      company: "",
      email: "",
      phone: "",
      items: [
        {
          productSlug: preset?.slug ?? "",
          productName: preset?.label ?? "",
          colorName: "",
          quantity: 1,
          note: "",
        },
      ],
      deliveryLocation: "",
      message: "",
    },
  });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "items" });
  const itemErrors = form.formState.errors.items;

  if (status.state === "done") {
    return (
      <SuccessPanel reference={status.reference} title="Quotation request received">
        Our sales team will email your quotation, usually within one business day.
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
      <fieldset className="space-y-4">
        <legend className="text-lg font-bold text-ink-950">Products</legend>
        <ul className="space-y-4">
          {fields.map((field, i) => {
            const slug = form.watch(`items.${i}.productSlug`);
            const isOther = slug === OTHER;
            const err = Array.isArray(itemErrors) ? itemErrors[i] : undefined;
            return (
              <li key={field.id} className="rounded-2xl bg-sand-100/70 p-4">
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_7rem]">
                  <label className="block">
                    <span className="text-xs font-semibold text-ink-700">Product</span>
                    <select
                      value={slug ?? ""}
                      onChange={(e) => {
                        const v = e.target.value;
                        const p = products.find((x) => x.slug === v);
                        form.setValue(`items.${i}.productSlug`, v === OTHER ? OTHER : v);
                        form.setValue(`items.${i}.productName`, p ? p.label : "", {
                          shouldValidate: Boolean(p),
                        });
                      }}
                      className="mt-1 h-11 w-full rounded-xl border border-sand-300 bg-white px-3 text-sm outline-none focus:border-orange-500"
                    >
                      <option value="">Choose a product…</option>
                      {products.map((p) => (
                        <option key={p.slug} value={p.slug}>
                          {p.label}
                        </option>
                      ))}
                      <option value={OTHER}>Other / not listed</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold text-ink-700">Quantity</span>
                    <input
                      type="number"
                      min={1}
                      inputMode="numeric"
                      {...form.register(`items.${i}.quantity`)}
                      className="mt-1 h-11 w-full rounded-xl border border-sand-300 bg-white px-3 text-sm outline-none focus:border-orange-500"
                    />
                  </label>
                </div>
                {isOther && (
                  <input
                    {...form.register(`items.${i}.productName`)}
                    placeholder="Product name or code"
                    className="mt-3 h-11 w-full rounded-xl border border-sand-300 bg-white px-3 text-sm outline-none focus:border-orange-500"
                  />
                )}
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <input
                    {...form.register(`items.${i}.colorName`)}
                    placeholder="Color (if any)"
                    className="h-11 w-full rounded-xl border border-sand-300 bg-white px-3 text-sm outline-none focus:border-orange-500"
                  />
                  <input
                    {...form.register(`items.${i}.note`)}
                    placeholder="Note, e.g. pail size"
                    className="h-11 w-full rounded-xl border border-sand-300 bg-white px-3 text-sm outline-none focus:border-orange-500"
                  />
                </div>
                {(err?.productName || err?.quantity) && (
                  <p className="mt-2 text-xs font-medium text-destructive">
                    {err.productName?.message ?? err.quantity?.message}
                  </p>
                )}
                {fields.length > 1 && (
                  <button
                    type="button"
                    onClick={() => remove(i)}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-ink-500 hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" aria-hidden /> Remove
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {fields.length < 30 && (
          <button
            type="button"
            onClick={() =>
              append({ productSlug: "", productName: "", colorName: "", quantity: 1, note: "" })
            }
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold text-ink-900 ring-1 ring-sand-300 hover:bg-sand-100"
          >
            <Plus className="size-4" aria-hidden /> Add another product
          </button>
        )}
      </fieldset>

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
          />
        </div>
        <TextField
          form={form}
          name="deliveryLocation"
          label="Delivery location"
          placeholder="City / province"
        />
        <TextAreaField
          form={form}
          name="message"
          label="Project details"
          placeholder="Surface, area, timeline, or anything else we should know."
        />
        <FileField files={files} setFiles={setFiles} label="Drawings, BOQ or photos" />
      </fieldset>

      <div className="space-y-5 border-t border-sand-100 pt-6">
        <ConsentField form={form} />
        <Turnstile />
        <SubmitRow
          pending={form.formState.isSubmitting}
          status={status}
          label="Request quotation"
        />
      </div>
    </form>
  );
}
