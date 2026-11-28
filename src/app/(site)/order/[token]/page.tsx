import { Banknote, CheckCircle2, Clock, FileDown, MapPin, Store, Truck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { site } from "@/config/site";
import { formatPHP } from "@/lib/money";
import {
  getOrderByToken,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  type PublicOrder,
} from "@/lib/orders/queries";
import { getStoreSettings } from "@/lib/settings";

import { PurchaseTracker } from "@/components/site/tracking";

import { PayNowButton, ProofUpload } from "./payment-actions";

export const metadata: Metadata = {
  title: "Your Order",
  robots: { index: false, follow: false },
};

export default function OrderPage(props: PageProps<"/order/[token]">) {
  return (
    <div className="mx-auto max-w-5xl px-4 pt-[calc(var(--nav-space)+1.5rem)] pb-10 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-white" />}>
        <OrderDetails params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function OrderDetails({
  params,
  searchParams,
}: Pick<PageProps<"/order/[token]">, "params" | "searchParams">) {
  const { token } = await params;
  const returnedFromPayment = (await searchParams).paid === "1";
  const order = await getOrderByToken(token);
  if (!order) notFound();
  const settings = await getStoreSettings();
  const paid = order.paymentStatus === "PAID";

  return (
    <div className="space-y-8">
      <PurchaseTracker orderNumber={order.orderNumber} totalCentavos={order.totalCentavos} />
      <header className="rounded-3xl bg-ink-950 p-8 text-white sm:p-10">
        <div className="flex items-center gap-3 text-orange-400">
          <CheckCircle2 className="size-6" aria-hidden />
          <span className="eyebrow">Order received</span>
        </div>
        <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">
          Thank you, {order.customerName.split(" ")[0]}!
        </h1>
        <p className="mt-3 text-ink-200">
          Order <strong className="font-mono text-white">{order.orderNumber}</strong> · placed{" "}
          {order.createdAt.toLocaleDateString("en-PH", {
            dateStyle: "long",
            timeZone: site.timeZone,
          })}
          . We sent a confirmation to {order.email}. Keep this page&apos;s link to check your order.
        </p>
        <dl className="mt-6 flex flex-wrap gap-3 text-sm">
          <Badge label="Status" value={ORDER_STATUS_LABELS[order.status] ?? order.status} />
          <Badge
            label="Payment"
            value={PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus}
          />
        </dl>
      </header>

      {!paid && returnedFromPayment && order.paymentMethod === "PAYMONGO" && (
        <p className="rounded-2xl bg-sand-100 px-5 py-4 text-sm text-ink-800" role="status">
          Thanks! We&apos;re confirming your payment with PayMongo — this page updates in a moment.
          Refresh if the status hasn&apos;t changed.
        </p>
      )}

      {!paid && (
        <PaymentInstructions
          order={order}
          bankAccounts={settings.bankAccounts}
          gcashAccounts={settings.gcashAccounts}
          pickupAddress={settings.pickup.address}
        />
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="rounded-3xl border border-sand-200 bg-white p-6 shadow-soft sm:p-8">
          <h2 className="text-lg font-bold text-ink-950">Items</h2>
          <ul className="mt-4 divide-y divide-sand-100">
            {order.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-4 py-3 text-sm">
                <div>
                  <p className="font-semibold text-ink-950">
                    {i.quantity} × {i.productName}
                  </p>
                  <p className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                    {i.colorHex && (
                      <span
                        className="size-3 rounded-full ring-1 ring-black/15"
                        style={{ background: i.colorHex }}
                        aria-hidden
                      />
                    )}
                    {[
                      i.productCode,
                      i.colorName,
                      i.customColorCode,
                      `${formatPHP(i.unitPriceCentavos)} / ${i.unit}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <span className="font-semibold text-ink-950 tabular-nums">
                  {formatPHP(i.lineTotalCentavos)}
                </span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-sand-200 pt-4 text-sm">
            <Line label="Subtotal" value={formatPHP(order.subtotalCentavos)} />
            <Line
              label="Delivery"
              value={
                order.fulfillment === "PICKUP"
                  ? "Free pick-up"
                  : order.deliveryFeeCentavos === null
                    ? "To be confirmed"
                    : formatPHP(order.deliveryFeeCentavos)
              }
            />
            <Line
              label={order.vatMode === "INCLUSIVE" ? "VAT included (12%)" : "VAT (12%)"}
              value={formatPHP(order.vatCentavos)}
            />
            <div className="flex justify-between border-t border-sand-200 pt-3 text-base">
              <dt className="font-bold text-ink-950">Total</dt>
              <dd className="font-extrabold text-ink-950 tabular-nums">
                {formatPHP(order.totalCentavos)}
              </dd>
            </div>
          </dl>
        </section>

        <aside className="space-y-6">
          <section className="rounded-3xl border border-sand-200 bg-white p-6 text-sm shadow-soft">
            <h2 className="flex items-center gap-2 font-bold text-ink-950">
              {order.fulfillment === "PICKUP" ? (
                <Store className="size-4 text-orange-700" aria-hidden />
              ) : (
                <Truck className="size-4 text-orange-700" aria-hidden />
              )}
              {order.fulfillment === "PICKUP" ? "Pick-up" : "Delivery"}
            </h2>
            <p className="mt-3 flex gap-2 text-ink-800">
              <MapPin className="mt-0.5 size-4 shrink-0 text-ink-500" aria-hidden />
              {order.fulfillment === "PICKUP"
                ? settings.pickup.address
                : [
                    order.street,
                    order.barangayName,
                    order.cityName,
                    order.provinceName,
                    order.regionName,
                    order.postalCode,
                  ]
                    .filter(Boolean)
                    .join(", ")}
            </p>
            {order.landmark && <p className="mt-2 text-muted-foreground">{order.landmark}</p>}
          </section>
          <section className="rounded-3xl border border-sand-200 bg-white p-6 text-sm shadow-soft">
            <h2 className="flex items-center gap-2 font-bold text-ink-950">
              <Clock className="size-4 text-orange-700" aria-hidden /> Timeline
            </h2>
            <ol className="mt-3 space-y-2">
              {order.statusHistory.map((h, i) => (
                <li key={i} className="flex justify-between gap-3">
                  <span className="text-ink-900">
                    {ORDER_STATUS_LABELS[h.toStatus] ?? h.toStatus}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {h.createdAt.toLocaleString("en-PH", {
                      dateStyle: "medium",
                      timeStyle: "short",
                      timeZone: site.timeZone,
                    })}
                  </span>
                </li>
              ))}
            </ol>
          </section>
          <a
            href={`/api/orders/${order.publicToken}/pdf`}
            target="_blank"
            rel="noopener"
            className="flex h-11 items-center justify-center gap-2 rounded-full bg-ink-900 text-sm font-semibold text-white hover:bg-ink-800"
          >
            <FileDown className="size-4" aria-hidden /> Download order form (PDF)
          </a>
          <p className="text-sm text-ink-700">
            Questions? Call {site.contact.telephone.display} or{" "}
            <Link href="/contact" className="font-semibold text-teal-700 underline">
              message us
            </Link>{" "}
            with your order number.
          </p>
        </aside>
      </div>
    </div>
  );
}

const NEXT_STEP: Record<PublicOrder["paymentMethod"], string> = {
  GCASH: "pay by GCash",
  BANK_TRANSFER: "pay by bank transfer",
  COD: "cash on delivery",
  PAY_ON_PICKUP: "pay on pick-up",
  PAYMONGO: "pay online",
};

function PaymentInstructions({
  order,
  bankAccounts,
  gcashAccounts,
  pickupAddress,
}: {
  order: PublicOrder;
  bankAccounts: { bank: string; accountName: string; accountNumber: string; branch?: string }[];
  gcashAccounts: { accountName: string; number: string }[];
  pickupAddress: string;
}) {
  const proofBlock =
    order.paymentStatus === "AWAITING_VERIFICATION" ? (
      <p className="rounded-xl bg-white px-4 py-3 font-medium text-ink-950 ring-1 ring-orange-200">
        We received your proof of payment and are verifying it. We&apos;ll email you once it&apos;s
        confirmed.
      </p>
    ) : (
      <ProofUpload token={order.publicToken} />
    );
  return (
    <section className="rounded-3xl border-2 border-orange-300 bg-orange-50 p-6 sm:p-8">
      <h2 className="flex items-center gap-2 text-lg font-bold text-ink-950">
        <Banknote className="size-5 text-orange-700" aria-hidden />
        Next step: {NEXT_STEP[order.paymentMethod]}
      </h2>
      {order.paymentMethod === "GCASH" && (
        <div className="mt-4 space-y-4 text-sm text-ink-800">
          <p>
            Open GCash → <strong className="text-ink-950">Send Money</strong> and send{" "}
            <strong className="text-ink-950">{formatPHP(order.totalCentavos)}</strong>
            {order.deliveryFeeCentavos === null &&
              " (plus the delivery fee we'll confirm by email)"}{" "}
            to the number below. Put your order number{" "}
            <strong className="font-mono">{order.orderNumber}</strong> in the message, then upload
            the screenshot of the confirmation here.
          </p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {gcashAccounts.map((g) => (
              <li key={g.number} className="rounded-2xl bg-white p-4 ring-1 ring-orange-200">
                <p className="text-xs font-semibold tracking-wide text-ink-800 uppercase">GCash</p>
                <p className="font-mono text-lg font-bold text-ink-950">{g.number}</p>
                <p>{g.accountName}</p>
              </li>
            ))}
          </ul>
          {proofBlock}
        </div>
      )}
      {order.paymentMethod === "BANK_TRANSFER" && (
        <div className="mt-4 space-y-4 text-sm text-ink-800">
          <p>
            Transfer <strong className="text-ink-950">{formatPHP(order.totalCentavos)}</strong>
            {order.deliveryFeeCentavos === null &&
              " (plus the delivery fee we'll confirm by email)"}{" "}
            from your bank to one of these accounts (bank-to-bank transfer or deposit), using your
            order number <strong className="font-mono">{order.orderNumber}</strong> as the
            reference:
          </p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {bankAccounts.map((b) => (
              <li key={b.accountNumber} className="rounded-2xl bg-white p-4 ring-1 ring-orange-200">
                <p className="font-semibold text-ink-950">{b.bank}</p>
                <p>{b.accountName}</p>
                <p className="font-mono text-ink-950">{b.accountNumber}</p>
                {b.branch && <p className="text-xs text-muted-foreground">{b.branch}</p>}
              </li>
            ))}
          </ul>
          {proofBlock}
        </div>
      )}
      {order.paymentMethod === "COD" && (
        <p className="mt-3 text-sm text-ink-800">
          Please prepare <strong>{formatPHP(order.totalCentavos)}</strong> in cash for the driver.
          We&apos;ll call you to schedule the delivery.
        </p>
      )}
      {order.paymentMethod === "PAY_ON_PICKUP" && (
        <p className="mt-3 text-sm text-ink-800">
          Pay <strong>{formatPHP(order.totalCentavos)}</strong> when you collect at {pickupAddress}.
          We&apos;ll email you when your order is ready.
        </p>
      )}
      {order.paymentMethod === "PAYMONGO" &&
        (order.paymentStatus === "AWAITING_VERIFICATION" ? (
          <p className="mt-3 text-sm text-ink-800">
            We received a payment and are checking it against your order. We&apos;ll email you
            shortly.
          </p>
        ) : order.fulfillment === "DELIVERY" && order.deliveryFeeCentavos === null ? (
          <p className="mt-3 text-sm text-ink-800">
            We&apos;ll email you a payment link once your delivery fee is confirmed.
          </p>
        ) : (
          <>
            <p className="mt-3 text-sm text-ink-800">
              Your order is reserved but not yet paid. Complete the payment securely on PayMongo.
            </p>
            <PayNowButton token={order.publicToken} amount={formatPHP(order.totalCentavos)} />
          </>
        ))}
    </section>
  );
}

function Badge({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-full bg-white/10 px-4 py-1.5">
      <dt className="inline text-ink-300">{label}: </dt>
      <dd className="inline font-semibold text-white">{value}</dd>
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-ink-700">{label}</dt>
      <dd className="font-semibold text-ink-950 tabular-nums">{value}</dd>
    </div>
  );
}
