"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  CreditCard,
  Landmark,
  Loader2,
  Lock,
  MapPin,
  Smartphone,
  Store,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch, type FieldPath } from "react-hook-form";

import { colorLabel } from "@/components/cart/cart-drawer";
import {
  Honeypot,
  SelectField,
  TextAreaField,
  TextField,
  Turnstile,
} from "@/components/forms/form-kit";
import { cartSubtotal } from "@/lib/cart/lines";
import { useCart } from "@/lib/cart/store";
import {
  allowedPaymentMethods,
  computeTotals,
  PAYMENT_LABELS,
  resolveZone,
  type PaymentMethodName,
  type ZoneRule,
} from "@/lib/checkout/rules";
import {
  checkoutSchema,
  CUSTOMER_TYPES,
  type CheckoutData,
  type CheckoutInput,
} from "@/lib/checkout/schema";
import { formatPHP } from "@/lib/money";
import { cn } from "@/lib/utils";

import { placeOrderAction } from "./actions";
import { AddressFields } from "./address-fields";

export interface CheckoutConfig {
  zones: ZoneRule[];
  vat: { mode: "inclusive" | "exclusive"; rateBps: number };
  minimumOrderCentavos: number;
  pickup: { enabled: boolean; label: string; address: string; payOnPickupAllowed: boolean };
  paymongoEnabled: boolean;
}

const STEPS = ["Your details", "Delivery", "Payment", "Review"] as const;

const STEP_FIELDS: FieldPath<CheckoutInput>[][] = [
  ["customerName", "company", "email", "phone", "customerType", "tin"],
  ["fulfillment", "address"],
  ["paymentMethod"],
  ["agreeToTerms", "customerNotes"],
];

function stepOf(path: string): number {
  const i = STEP_FIELDS.findIndex((fields) =>
    fields.some((f) => path === f || path.startsWith(`${f}.`)),
  );
  return i === -1 ? 3 : i;
}

export function CheckoutFlow({ config }: { config: CheckoutConfig }) {
  const router = useRouter();
  const hydrated = useCart((s) => s.hydrated);
  const lines = useCart((s) => s.lines);
  const clear = useCart((s) => s.clear);

  const [step, setStep] = useState(0);
  const [area, setArea] = useState<{ region10: string | null; province10: string | null }>({
    region10: null,
    province10: null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [lineErrors, setLineErrors] = useState<{ variantId: string; message: string }[]>([]);

  const form = useForm<CheckoutInput, unknown, CheckoutData>({
    resolver: zodResolver(checkoutSchema),
    mode: "onTouched",
    defaultValues: {
      customerName: "",
      company: "",
      email: "",
      phone: "",
      tin: "",
      fulfillment: "DELIVERY",
      address: {
        regionCode: "",
        provinceCode: "",
        cityCode: "",
        barangayCode: "",
        street: "",
        landmark: "",
        postalCode: "",
        siteContactName: "",
        siteContactPhone: "",
        preferredDate: "",
      },
      customerNotes: "",
      lines: [],
    },
  });

  const fulfillment = useWatch({ control: form.control, name: "fulfillment" });
  const paymentMethod = useWatch({ control: form.control, name: "paymentMethod" });
  const agreed = useWatch({ control: form.control, name: "agreeToTerms" });

  // Keep the basket in the form (prices are NOT sent — the server prices everything).
  useEffect(() => {
    form.setValue(
      "lines",
      lines.map((l) => ({
        variantId: l.variantId,
        quantity: l.quantity,
        colorName: l.colorName,
        customColorCode: l.customColorCode,
      })),
    );
  }, [lines, form]);

  const zone = useMemo(
    () => (area.region10 ? resolveZone(config.zones, area.region10, area.province10) : null),
    [area, config.zones],
  );
  const methods = allowedPaymentMethods({
    fulfillment,
    zone,
    paymongoEnabled: config.paymongoEnabled,
    payOnPickupAllowed: config.pickup.payOnPickupAllowed,
  });

  // Drop a payment choice that is no longer allowed (e.g. switched to pick-up)
  useEffect(() => {
    if (paymentMethod && !methods.includes(paymentMethod)) {
      form.setValue("paymentMethod", undefined as unknown as CheckoutInput["paymentMethod"]);
    }
  }, [methods, paymentMethod, form]);

  const subtotal = cartSubtotal(lines);
  const fee = fulfillment === "PICKUP" ? 0 : zone ? zone.feeCentavos : undefined;
  const totals = computeTotals(subtotal, fee === undefined ? 0 : fee, config.vat);

  async function next() {
    if (step === 1 && fulfillment === "DELIVERY") {
      const a = form.getValues("address");
      if (a && a.regionCode && !a.provinceCode && area.region10 !== "1300000000") {
        form.setError("address.provinceCode", { message: "Choose a province" });
        return;
      }
      if (area.region10 && !zone) {
        setServerError(
          "We don't deliver to this area online yet. Choose pick-up or request a quote.",
        );
        return;
      }
    }
    const fields =
      step === 1 && fulfillment === "PICKUP"
        ? (["fulfillment"] as FieldPath<CheckoutInput>[])
        : STEP_FIELDS[step];
    const ok = await form.trigger(fields);
    if (!ok) return;
    setServerError(null);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const el = e.currentTarget;
    if (fulfillment === "PICKUP") form.setValue("address", undefined);
    const valid = await form.trigger();
    if (!valid) {
      const errors = form.formState.errors;
      const first = Object.keys(errors)[0];
      const message =
        (first && (errors as Record<string, { message?: string } | undefined>)[first]?.message) ||
        "Please check your details.";
      setServerError(`${message}${first ? ` (${first})` : ""}`);
      if (first) setStep(stepOf(first));
      return;
    }
    const values = form.getValues();
    const fd = new FormData();
    fd.set("payload", JSON.stringify(values));
    const hp = el.elements.namedItem("website");
    fd.set("website", hp instanceof HTMLInputElement ? hp.value : "");
    const ts = el.elements.namedItem("cf-turnstile-response");
    if (ts instanceof HTMLInputElement) fd.set("cf-turnstile-response", ts.value);

    setSubmitting(true);
    setServerError(null);
    setLineErrors([]);
    try {
      const res = await placeOrderAction(fd);
      if (res.ok) {
        clear();
        if (/^https?:\/\//.test(res.redirectUrl)) window.location.assign(res.redirectUrl);
        else router.push(res.redirectUrl);
        return;
      }
      setServerError(res.error);
      setLineErrors(res.lineErrors ?? []);
      const entries = Object.entries(res.fieldErrors ?? {});
      for (const [path, message] of entries) {
        form.setError(path as FieldPath<CheckoutInput>, { message });
      }
      if (entries[0]) setStep(stepOf(entries[0][0]));
      setSubmitting(false);
    } catch {
      setServerError("We couldn't reach the server. Check your connection and try again.");
      setSubmitting(false);
    }
  }

  if (!hydrated) return <div className="h-96 animate-pulse rounded-3xl bg-white" aria-busy />;
  if (lines.length === 0) {
    return (
      <div className="rounded-3xl border border-sand-200 bg-white p-12 text-center shadow-soft">
        <h2 className="text-xl font-bold text-ink-950">Your basket is empty</h2>
        <p className="mt-2 text-muted-foreground">Add products before checking out.</p>
        <Link
          href="/shop"
          className="mt-8 inline-flex h-12 items-center rounded-full bg-orange-500 px-7 font-semibold text-ink-950"
        >
          Shop products
        </Link>
      </div>
    );
  }
  const belowMinimum = subtotal < config.minimumOrderCentavos;

  return (
    <form
      onSubmit={submit}
      noValidate
      className="relative grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]"
    >
      <Honeypot />
      <div className="space-y-6">
        <Stepper step={step} onJump={(i) => i < step && setStep(i)} />

        <section className="rounded-3xl border border-sand-200 bg-white p-6 shadow-soft sm:p-8">
          {step === 0 && (
            <div className="space-y-5">
              <h2 className="text-xl font-bold text-ink-950">Your details</h2>
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField
                  form={form}
                  name="customerName"
                  label="Full name"
                  required
                  autoComplete="name"
                />
                <TextField form={form} name="company" label="Company" autoComplete="organization" />
                <TextField
                  form={form}
                  name="email"
                  label="Email"
                  required
                  type="email"
                  autoComplete="email"
                  hint="We send your order confirmation here"
                />
                <TextField
                  form={form}
                  name="phone"
                  label="Mobile number"
                  required
                  type="tel"
                  autoComplete="tel"
                  placeholder="0917 123 4567"
                />
                <CustomerTypeSelect form={form} />
                <TextField
                  form={form}
                  name="tin"
                  label="TIN"
                  hint="For official receipts in your company's name"
                />
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-ink-950">How would you like to receive it?</h2>
              <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Fulfilment">
                <ChoiceCard
                  checked={fulfillment === "DELIVERY"}
                  onSelect={() => form.setValue("fulfillment", "DELIVERY")}
                  icon={Truck}
                  title="Delivery"
                  detail="To your home, store or project site"
                />
                {config.pickup.enabled && (
                  <ChoiceCard
                    checked={fulfillment === "PICKUP"}
                    onSelect={() => form.setValue("fulfillment", "PICKUP")}
                    icon={Store}
                    title="Free pick-up"
                    detail="At our plant in Naic, Cavite"
                  />
                )}
              </div>
              {fulfillment === "DELIVERY" ? (
                <>
                  <AddressFields form={form} onAreaChange={setArea} />
                  {area.region10 && (
                    <p
                      className={cn(
                        "rounded-xl px-4 py-3 text-sm",
                        zone ? "bg-sand-100 text-ink-800" : "bg-destructive/10 text-destructive",
                      )}
                    >
                      {zone
                        ? zone.feeCentavos === null
                          ? `${zone.name}: our team will confirm the delivery fee after you order.`
                          : `${zone.name} delivery: ${formatPHP(zone.feeCentavos)}${zone.codAllowed ? " · cash on delivery available" : ""}`
                        : "We don't deliver to this area online yet — choose pick-up or request a quote."}
                    </p>
                  )}
                </>
              ) : (
                <div className="flex gap-3 rounded-2xl bg-sand-100 p-5 text-sm text-ink-800">
                  <MapPin className="size-5 shrink-0 text-orange-700" aria-hidden />
                  <div>
                    <p className="font-semibold text-ink-950">{config.pickup.label}</p>
                    <p className="mt-1">{config.pickup.address}</p>
                    <p className="mt-2 text-muted-foreground">
                      We&apos;ll email you when your order is ready for pick-up.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <h2 className="text-xl font-bold text-ink-950">Payment</h2>
              <div className="grid gap-3" role="radiogroup" aria-label="Payment method">
                {methods.map((m) => (
                  <ChoiceCard
                    key={m}
                    checked={paymentMethod === m}
                    onSelect={() => form.setValue("paymentMethod", m, { shouldValidate: true })}
                    title={PAYMENT_LABELS[m].title}
                    detail={PAYMENT_LABELS[m].detail}
                    icon={PAYMENT_ICONS[m]}
                  />
                ))}
              </div>
              {fulfillment === "PICKUP" && (
                <p className="rounded-xl bg-sand-100 px-4 py-3 text-sm text-ink-800">
                  Pick-up orders are paid before collection, by GCash or bank transfer. We&apos;ll
                  email you when your order is ready.
                </p>
              )}
              {form.formState.errors.paymentMethod && (
                <p className="text-sm font-medium text-destructive">
                  {form.formState.errors.paymentMethod.message}
                </p>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-ink-950">Review your order</h2>
              <ReviewSummary
                values={form.getValues()}
                zoneName={zone?.name ?? null}
                pickup={config.pickup}
              />
              <TextAreaField
                form={form}
                name="customerNotes"
                label="Notes for our team"
                rows={3}
                placeholder="e.g. call before delivery, gate pass needed"
              />
              <label className="flex cursor-pointer gap-3 text-sm leading-relaxed text-ink-800">
                <input
                  type="checkbox"
                  name="agreeToTerms"
                  checked={agreed === true}
                  onChange={(e) =>
                    form.setValue(
                      "agreeToTerms",
                      (e.target.checked ? true : false) as CheckoutInput["agreeToTerms"],
                      { shouldValidate: true },
                    )
                  }
                  className="mt-0.5 size-4 accent-orange-600"
                />
                <span>
                  I agree to the{" "}
                  <Link
                    href="/legal/terms"
                    target="_blank"
                    className="font-semibold text-teal-700 underline"
                  >
                    Terms of Sale
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/legal/privacy"
                    target="_blank"
                    className="font-semibold text-teal-700 underline"
                  >
                    Privacy Policy
                  </Link>
                  , and understand custom colors are confirmed by CPPMI before production.
                </span>
              </label>
              {form.formState.errors.agreeToTerms && (
                <p className="text-xs font-medium text-destructive">
                  {form.formState.errors.agreeToTerms.message}
                </p>
              )}
              <Turnstile />
            </div>
          )}

          {serverError && (
            <p
              role="alert"
              className="mt-6 rounded-xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
            >
              {serverError}
            </p>
          )}

          <div className="mt-8 flex items-center justify-between gap-3 border-t border-sand-100 pt-6">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                // Keep focus where it is: blurring a field re-validates it, its error text can
                // disappear and shift the layout mid-click, so the click would miss the button.
                onMouseDown={(e) => e.preventDefault()}
                className="inline-flex h-11 items-center gap-1.5 rounded-full px-5 text-sm font-semibold text-ink-900 ring-1 ring-sand-300 hover:bg-sand-100"
              >
                <ArrowLeft className="size-4" aria-hidden /> Back
              </button>
            ) : (
              <Link href="/basket" className="text-sm font-semibold text-ink-700 hover:underline">
                ← Edit basket
              </Link>
            )}
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={next}
                // Keep focus where it is: blurring a field re-validates it, its error text can
                // disappear and shift the layout mid-click, so the click would miss the button.
                onMouseDown={(e) => e.preventDefault()}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-ink-900 px-7 font-semibold text-white hover:bg-ink-800"
              >
                Continue <ArrowRight className="size-4" aria-hidden />
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting || belowMinimum}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-orange-500 px-7 font-semibold text-ink-950 shadow-[0_10px_30px_-12px_rgb(253_102_0/0.8)] hover:bg-orange-400 disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Lock className="size-4" aria-hidden />
                )}
                {submitting
                  ? "Placing order…"
                  : paymentMethod === "PAYMONGO"
                    ? "Place order & pay"
                    : "Place order"}
              </button>
            )}
          </div>
        </section>
      </div>

      <aside className="h-fit space-y-4 rounded-3xl border border-sand-200 bg-white p-6 shadow-soft lg:sticky lg:top-28">
        <h2 className="text-lg font-bold text-ink-950">Order summary</h2>
        <ul className="divide-y divide-sand-100 text-sm">
          {lines.map((l) => {
            const err = lineErrors.find((e) => e.variantId === l.variantId);
            return (
              <li key={l.lineId} className="flex justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-semibold text-ink-950">
                    {l.quantity} × {l.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {[l.code, colorLabel(l), l.unit].filter(Boolean).join(" · ")}
                  </p>
                  {err && (
                    <p className="mt-1 text-xs font-medium text-destructive">{err.message}</p>
                  )}
                </div>
                <span className="shrink-0 font-semibold text-ink-950 tabular-nums">
                  {formatPHP(l.unitPriceCentavos * l.quantity)}
                </span>
              </li>
            );
          })}
        </ul>
        <dl className="space-y-2 border-t border-sand-200 pt-4 text-sm">
          <Row label="Subtotal" value={formatPHP(subtotal)} />
          <Row
            label="Delivery"
            value={
              fulfillment === "PICKUP"
                ? "Free pick-up"
                : fee === undefined
                  ? "Enter your address"
                  : fee === null
                    ? "Quoted after order"
                    : formatPHP(fee)
            }
          />
          <Row
            label={config.vat.mode === "inclusive" ? "VAT included (12%)" : "VAT (12%)"}
            value={formatPHP(totals.vatCentavos)}
            muted
          />
        </dl>
        <div className="flex items-baseline justify-between border-t border-sand-200 pt-4">
          <span className="font-semibold text-ink-950">Total</span>
          <span className="text-2xl font-extrabold text-ink-950 tabular-nums">
            {formatPHP(totals.totalCentavos)}
          </span>
        </div>
        {fee === null && (
          <p className="text-xs text-muted-foreground">
            Plus a delivery fee we&apos;ll confirm by email.
          </p>
        )}
        {belowMinimum && (
          <p className="text-xs font-medium text-destructive">
            Minimum order is {formatPHP(config.minimumOrderCentavos)}.
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          Final prices are confirmed by our system when you place the order.
        </p>
      </aside>
    </form>
  );
}

function Stepper({ step, onJump }: { step: number; onJump: (i: number) => void }) {
  return (
    <ol className="flex items-center gap-2 overflow-x-auto text-sm" aria-label="Checkout steps">
      {STEPS.map((label, i) => (
        <li key={label} className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onJump(i)}
            disabled={i >= step}
            aria-current={i === step ? "step" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-full py-1.5 pr-3 pl-1.5 whitespace-nowrap",
              i === step
                ? "bg-ink-900 text-white"
                : i < step
                  ? "text-ink-900 hover:bg-sand-100"
                  : "text-ink-500",
            )}
          >
            <span
              className={cn(
                "flex size-6 items-center justify-center rounded-full text-xs font-bold",
                i === step
                  ? "bg-orange-500 text-ink-950"
                  : i < step
                    ? "bg-ink-900 text-white"
                    : "bg-sand-200 text-ink-700",
              )}
            >
              {i < step ? <Check className="size-3.5" aria-hidden /> : i + 1}
            </span>
            {label}
          </button>
          {i < STEPS.length - 1 && <span className="h-px w-4 bg-sand-300" aria-hidden />}
        </li>
      ))}
    </ol>
  );
}

const PAYMENT_ICONS: Record<PaymentMethodName, typeof Truck> = {
  GCASH: Smartphone,
  BANK_TRANSFER: Landmark,
  COD: Banknote,
  PAYMONGO: CreditCard,
  PAY_ON_PICKUP: Store,
};

function ChoiceCard({
  checked,
  onSelect,
  title,
  detail,
  icon: Icon,
}: {
  checked: boolean;
  onSelect: () => void;
  title: string;
  detail: string;
  icon?: typeof Truck;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onSelect}
      className={cn(
        "flex items-start gap-3 rounded-2xl border p-4 text-left transition-all",
        checked
          ? "border-orange-500 bg-orange-50 ring-3 ring-orange-500/20"
          : "border-sand-300 hover:border-ink-300",
      )}
    >
      <span
        className={cn(
          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2",
          checked ? "border-orange-600 bg-orange-600" : "border-sand-300",
        )}
        aria-hidden
      >
        {checked && <span className="size-2 rounded-full bg-white" />}
      </span>
      <span className="flex-1">
        <span className="flex items-center gap-2 font-semibold text-ink-950">
          {Icon && <Icon className="size-4 text-orange-700" aria-hidden />}
          {title}
        </span>
        <span className="mt-0.5 block text-sm text-ink-700">{detail}</span>
      </span>
    </button>
  );
}

function CustomerTypeSelect({
  form,
}: {
  form: ReturnType<typeof useForm<CheckoutInput, unknown, CheckoutData>>;
}) {
  return (
    <SelectField
      form={form}
      name="customerType"
      label="I am a…"
      required
      options={Object.keys(CUSTOMER_TYPES)}
      labels={CUSTOMER_TYPES}
    />
  );
}

function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className={cn("flex justify-between gap-3", muted && "text-muted-foreground")}>
      <dt className={muted ? "" : "text-ink-700"}>{label}</dt>
      <dd className={cn("tabular-nums", !muted && "font-semibold text-ink-950")}>{value}</dd>
    </div>
  );
}

function ReviewSummary({
  values,
  zoneName,
  pickup,
}: {
  values: CheckoutInput;
  zoneName: string | null;
  pickup: CheckoutConfig["pickup"];
}) {
  const pm = values.paymentMethod ? PAYMENT_LABELS[values.paymentMethod] : null;
  return (
    <dl className="grid gap-4 rounded-2xl bg-sand-100/70 p-5 text-sm sm:grid-cols-3">
      <div>
        <dt className="text-xs font-semibold tracking-wide text-ink-500 uppercase">Customer</dt>
        <dd className="mt-1 text-ink-900">
          {values.customerName}
          {values.company && (
            <>
              <br />
              {values.company}
            </>
          )}
          <br />
          {values.email}
          <br />
          {values.phone}
        </dd>
      </div>
      <div>
        <dt className="text-xs font-semibold tracking-wide text-ink-500 uppercase">
          {values.fulfillment === "PICKUP" ? "Pick-up" : "Delivery"}
        </dt>
        <dd className="mt-1 text-ink-900">
          {values.fulfillment === "PICKUP" ? (
            pickup.address
          ) : (
            <>
              {values.address?.street}
              {zoneName && (
                <>
                  <br />
                  Zone: {zoneName}
                </>
              )}
            </>
          )}
        </dd>
      </div>
      <div>
        <dt className="text-xs font-semibold tracking-wide text-ink-500 uppercase">Payment</dt>
        <dd className="mt-1 text-ink-900">{pm?.title ?? "—"}</dd>
      </div>
    </dl>
  );
}
