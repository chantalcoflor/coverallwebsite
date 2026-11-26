"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { useWatch, type UseFormReturn } from "react-hook-form";

import { TextField } from "@/components/forms/form-kit";
import type { CheckoutData, CheckoutInput } from "@/lib/checkout/schema";

export interface Place {
  code: string;
  code10: string;
  name: string;
}

type Level = "regions" | "provinces" | "cities" | "barangays";

async function load(level: Level, params: Record<string, string> = {}): Promise<Place[]> {
  const q = new URLSearchParams({ level, ...params });
  const res = await fetch(`/api/psgc?${q}`);
  if (!res.ok) throw new Error("Address list unavailable");
  return (await res.json()) as Place[];
}

/** Region → Province → City/Municipality → Barangay, from the PSGC lists. */
export function AddressFields({
  form,
  onAreaChange,
}: {
  form: UseFormReturn<CheckoutInput, unknown, CheckoutData>;
  /** 10-digit region / province codes for delivery-zone matching */
  onAreaChange: (area: { region10: string | null; province10: string | null }) => void;
}) {
  const [regions, setRegions] = useState<Place[]>([]);
  const [provinces, setProvinces] = useState<Place[] | null>(null);
  const [cities, setCities] = useState<Place[]>([]);
  const [barangays, setBarangays] = useState<Place[]>([]);
  const [loading, setLoading] = useState<Level | null>("regions");
  const [error, setError] = useState<string | null>(null);

  const v = useWatch({ control: form.control, name: "address" });
  const errs = form.formState.errors.address;

  useEffect(() => {
    load("regions")
      .then(setRegions)
      .catch(() =>
        setError("We couldn't load the address list. Check your connection and refresh."),
      )
      .finally(() => setLoading(null));
  }, []);

  async function run<T>(level: Level, fn: () => Promise<T>): Promise<T | null> {
    setLoading(level);
    setError(null);
    try {
      return await fn();
    } catch {
      setError("We couldn't load the address list. Please try again.");
      return null;
    } finally {
      setLoading(null);
    }
  }

  function set(field: "regionCode" | "provinceCode" | "cityCode" | "barangayCode", value: string) {
    form.setValue(`address.${field}`, value, { shouldValidate: value !== "", shouldDirty: true });
  }

  async function onRegion(code: string) {
    set("regionCode", code);
    set("provinceCode", "");
    set("cityCode", "");
    set("barangayCode", "");
    setProvinces(null);
    setCities([]);
    setBarangays([]);
    const region = regions.find((r) => r.code === code);
    onAreaChange({ region10: region?.code10 ?? null, province10: null });
    if (!code) return;
    const list = await run("provinces", () => load("provinces", { region: code }));
    if (!list) return;
    setProvinces(list);
    if (list.length === 0) {
      // Metro Manila: cities sit directly under the region
      const c = await run("cities", () => load("cities", { region: code }));
      if (c) setCities(c);
    }
  }

  async function onProvince(code: string) {
    set("provinceCode", code);
    set("cityCode", "");
    set("barangayCode", "");
    setCities([]);
    setBarangays([]);
    const region = regions.find((r) => r.code === v?.regionCode);
    const province = provinces?.find((p) => p.code === code);
    onAreaChange({ region10: region?.code10 ?? null, province10: province?.code10 ?? null });
    if (!code) return;
    const c = await run("cities", () => load("cities", { province: code }));
    if (c) setCities(c);
  }

  async function onCity(code: string) {
    set("cityCode", code);
    set("barangayCode", "");
    setBarangays([]);
    if (!code) return;
    const b = await run("barangays", () => load("barangays", { city: code }));
    if (b) setBarangays(b);
  }

  const hasProvinces = provinces === null || provinces.length > 0;

  return (
    <div className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <PlaceSelect
          label="Region"
          value={v?.regionCode ?? ""}
          options={regions}
          onChange={onRegion}
          loading={loading === "regions"}
          error={errs?.regionCode?.message}
        />
        {hasProvinces && (
          <PlaceSelect
            label="Province"
            value={v?.provinceCode ?? ""}
            options={provinces ?? []}
            onChange={onProvince}
            disabled={!v?.regionCode}
            loading={loading === "provinces"}
            error={errs?.provinceCode?.message}
          />
        )}
        <PlaceSelect
          label="City / Municipality"
          value={v?.cityCode ?? ""}
          options={cities}
          onChange={onCity}
          disabled={cities.length === 0}
          loading={loading === "cities"}
          error={errs?.cityCode?.message}
        />
        <PlaceSelect
          label="Barangay"
          value={v?.barangayCode ?? ""}
          options={barangays}
          onChange={(c) => set("barangayCode", c)}
          disabled={barangays.length === 0}
          loading={loading === "barangays"}
          error={errs?.barangayCode?.message}
        />
      </div>
      {error && <p className="text-sm font-medium text-destructive">{error}</p>}
      <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_9rem]">
        <TextField
          form={form}
          name="address.street"
          label="House / lot no., street, subdivision"
          required
          autoComplete="street-address"
        />
        <TextField
          form={form}
          name="address.postalCode"
          label="ZIP code"
          inputMode="numeric"
          maxLength={4}
          autoComplete="postal-code"
        />
      </div>
      <TextField
        form={form}
        name="address.landmark"
        label="Landmark / delivery notes"
        placeholder="e.g. beside the chapel, gate 2"
      />
      <div className="grid gap-5 sm:grid-cols-3">
        <TextField form={form} name="address.siteContactName" label="Receiver at site" />
        <TextField
          form={form}
          name="address.siteContactPhone"
          label="Receiver's phone"
          type="tel"
        />
        <TextField form={form} name="address.preferredDate" label="Preferred date" type="date" />
      </div>
    </div>
  );
}

function PlaceSelect({
  label,
  value,
  options,
  onChange,
  disabled,
  loading,
  error,
}: {
  label: string;
  value: string;
  options: Place[];
  onChange: (code: string) => void;
  disabled?: boolean;
  loading?: boolean;
  error?: string;
}) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="flex items-center gap-2 text-sm font-semibold text-ink-900">
        {label} <span className="text-orange-700">*</span>
        {loading && <Loader2 className="size-3.5 animate-spin text-ink-500" aria-label="Loading" />}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled || loading}
        aria-invalid={error ? true : undefined}
        className="h-12 w-full rounded-xl border border-sand-300 bg-white px-4 text-sm text-ink-950 outline-none focus:border-orange-500 focus:ring-3 focus:ring-orange-500/20 disabled:bg-sand-100 disabled:text-ink-300 aria-invalid:border-destructive"
      >
        <option value="">{loading ? "Loading…" : `Choose ${label.toLowerCase()}`}</option>
        {options.map((o) => (
          <option key={o.code} value={o.code}>
            {o.name}
          </option>
        ))}
      </select>
      {error && <p className="text-xs font-medium text-destructive">{error}</p>}
    </div>
  );
}
