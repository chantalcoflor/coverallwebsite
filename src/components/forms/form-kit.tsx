"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2, Paperclip, X } from "lucide-react";
import Link from "next/link";
import Script from "next/script";
import { useId, useRef, useState } from "react";
import {
  useForm,
  type DefaultValues,
  type FieldValues,
  type Path,
  type UseFormReturn,
} from "react-hook-form";
import type { z } from "zod";

import { storeConfig } from "@/config/store";
import { trackLead } from "@/lib/analytics";
import type { FormResult } from "@/lib/forms/schemas";
import { cn } from "@/lib/utils";

/* ── Submission hook ─────────────────────────────────────────────────────── */

type Status =
  { state: "idle" } | { state: "done"; reference: string } | { state: "error"; message: string };

export function useLeadForm<S extends z.ZodType<FieldValues, FieldValues>>(opts: {
  schema: S;
  action: (fd: FormData) => Promise<FormResult>;
  defaultValues: DefaultValues<z.input<S>>;
}) {
  const form = useForm<z.input<S>, unknown, z.output<S>>({
    resolver: zodResolver(opts.schema as never) as never,
    defaultValues: opts.defaultValues,
    mode: "onTouched",
  });
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const formRef = useRef<HTMLFormElement>(null);

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    // Honeypot and Turnstile token live outside react-hook-form: read them off the form.
    const el = event.currentTarget;
    const hp = el.elements.namedItem("website");
    const ts = el.elements.namedItem("cf-turnstile-response");
    const extras = {
      website: hp instanceof HTMLInputElement ? hp.value : "",
      token: ts instanceof HTMLInputElement ? ts.value : "",
    };
    return form.handleSubmit((values) => send(values, extras))(event);
  };

  async function send(values: z.output<S>, extras: { website: string; token: string }) {
    setStatus({ state: "idle" });
    const fd = new FormData();
    fd.set("payload", JSON.stringify(values));
    for (const f of files) fd.append("files", f);
    fd.set("website", extras.website);
    if (extras.token) fd.set("cf-turnstile-response", extras.token);
    try {
      const res = await opts.action(fd);
      if (res.ok) {
        setStatus({ state: "done", reference: res.reference });
        trackLead(res.reference.split("-")[0] ?? "lead");
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      for (const [path, message] of Object.entries(res.fieldErrors ?? {})) {
        form.setError(path as Path<z.input<S>>, { message });
      }
      setStatus({ state: "error", message: res.error });
    } catch {
      setStatus({
        state: "error",
        message: "Could not send. Check your connection and try again.",
      });
    }
  }

  return { form, files, setFiles, status, onSubmit, formRef };
}

/* ── Field primitives ────────────────────────────────────────────────────── */

const inputCls =
  "w-full rounded-xl border border-sand-300 bg-white px-4 text-sm text-ink-950 outline-none transition-shadow placeholder:text-ink-300 focus:border-orange-500 focus:ring-3 focus:ring-orange-500/20 aria-invalid:border-destructive aria-invalid:ring-destructive/15";

interface FieldProps<T extends FieldValues, O extends FieldValues> {
  form: UseFormReturn<T, unknown, O>;
  name: Path<T>;
  label: string;
  hint?: string;
  required?: boolean;
  /** Replaces the "(optional)" label note, e.g. "(or phone)"; false hides it */
  optionalNote?: string | false;
  className?: string;
}

function errorOf<T extends FieldValues, O extends FieldValues>(
  form: UseFormReturn<T, unknown, O>,
  name: string,
) {
  const parts = name.split(".");
  let cur: unknown = form.formState.errors;
  for (const p of parts) cur = (cur as Record<string, unknown> | undefined)?.[p];
  return (cur as { message?: string } | undefined)?.message;
}

function FieldShell({
  id,
  label,
  hint,
  required,
  optionalNote,
  error,
  className,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  required?: boolean;
  optionalNote?: string | false;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-semibold text-ink-900">
        {label}
        {required ? (
          <span className="text-orange-700"> *</span>
        ) : (
          optionalNote !== false && (
            <span className="font-normal text-ink-500"> {optionalNote ?? "(optional)"}</span>
          )
        )}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

export function TextField<T extends FieldValues, O extends FieldValues>({
  form,
  name,
  label,
  hint,
  required,
  optionalNote,
  className,
  ...input
}: FieldProps<T, O> & Omit<React.InputHTMLAttributes<HTMLInputElement>, "name" | "form">) {
  const id = useId();
  const error = errorOf(form, name);
  return (
    <FieldShell
      id={id}
      label={label}
      hint={hint}
      required={required}
      optionalNote={optionalNote}
      error={error}
      className={className}
    >
      <input
        id={id}
        {...input}
        {...form.register(name)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn(inputCls, "h-12")}
      />
    </FieldShell>
  );
}

export function TextAreaField<T extends FieldValues, O extends FieldValues>({
  form,
  name,
  label,
  hint,
  required,
  className,
  rows = 5,
  placeholder,
}: FieldProps<T, O> & { rows?: number; placeholder?: string }) {
  const id = useId();
  const error = errorOf(form, name);
  return (
    <FieldShell
      id={id}
      label={label}
      hint={hint}
      required={required}
      error={error}
      className={className}
    >
      <textarea
        id={id}
        rows={rows}
        placeholder={placeholder}
        {...form.register(name)}
        aria-invalid={error ? true : undefined}
        className={cn(inputCls, "py-3")}
      />
    </FieldShell>
  );
}

export function SelectField<T extends FieldValues, O extends FieldValues>({
  form,
  name,
  label,
  hint,
  required,
  className,
  options,
  labels,
  placeholder = "Choose…",
}: FieldProps<T, O> & {
  options: readonly string[];
  /** Display text per option value (defaults to the value itself) */
  labels?: Readonly<Record<string, string>>;
  placeholder?: string;
}) {
  const id = useId();
  const error = errorOf(form, name);
  return (
    <FieldShell
      id={id}
      label={label}
      hint={hint}
      required={required}
      error={error}
      className={className}
    >
      <select
        id={id}
        {...form.register(name)}
        aria-invalid={error ? true : undefined}
        className={cn(inputCls, "h-12")}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {labels?.[o] ?? o}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

export function ConsentField<T extends FieldValues, O extends FieldValues>({
  form,
}: {
  form: UseFormReturn<T, unknown, O>;
}) {
  const id = useId();
  const error = errorOf(form, "consent");
  return (
    <div>
      <label
        htmlFor={id}
        className="flex cursor-pointer gap-3 text-sm leading-relaxed text-ink-800"
      >
        <input
          id={id}
          type="checkbox"
          {...form.register("consent" as Path<T>)}
          className="mt-0.5 size-4 shrink-0 accent-orange-600"
        />
        <span>
          I agree that CPPMI may use my details to respond to this request, as described in the{" "}
          <Link
            href="/legal/privacy"
            className="font-semibold text-orange-700 underline"
            target="_blank"
          >
            Privacy Policy
          </Link>{" "}
          (Data Privacy Act of 2012).
        </span>
      </label>
      {error && <p className="mt-1.5 text-xs font-medium text-destructive">{error}</p>}
    </div>
  );
}

/** Hidden field bots fill in; real users never see it. */
export function Honeypot() {
  return (
    <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
      <label>
        Website
        <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
      </label>
    </div>
  );
}

/** Cloudflare Turnstile widget; renders nothing when no site key is configured. */
export function Turnstile() {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  if (!siteKey) return null;
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
      <div className="cf-turnstile" data-sitekey={siteKey} data-theme="light" />
    </>
  );
}

export function FileField({
  files,
  setFiles,
  label,
  hint,
  accept = "image/jpeg,image/png,image/webp,application/pdf",
}: {
  files: File[];
  setFiles: (f: File[]) => void;
  label: string;
  hint?: string;
  accept?: string;
}) {
  const id = useId();
  const [error, setError] = useState<string | null>(null);
  const { maxBytes, maxFilesPerForm } = storeConfig.uploads;

  function onPick(list: FileList | null) {
    if (!list) return;
    const next = [...files, ...Array.from(list)];
    const tooBig = next.find((f) => f.size > maxBytes);
    if (tooBig) return setError(`"${tooBig.name}" is larger than 5 MB.`);
    if (next.length > maxFilesPerForm) return setError(`Attach up to ${maxFilesPerForm} files.`);
    setError(null);
    setFiles(next);
  }

  return (
    <div className="space-y-2">
      <span className="block text-sm font-semibold text-ink-900">
        {label} <span className="font-normal text-ink-500">(optional)</span>
      </span>
      <label
        htmlFor={id}
        className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-sand-300 bg-white px-4 py-6 text-sm font-medium text-ink-700 transition-colors hover:border-orange-500 hover:bg-orange-50"
      >
        <Paperclip className="size-4 text-orange-700" aria-hidden />
        Choose photos or PDF files
      </label>
      <input
        id={id}
        type="file"
        multiple
        accept={accept}
        className="sr-only"
        onChange={(e) => {
          onPick(e.target.files);
          e.target.value = "";
        }}
      />
      <p className="text-xs text-muted-foreground">
        {hint ?? `JPG, PNG, WebP or PDF · up to ${maxFilesPerForm} files, 5 MB each`}
      </p>
      {error && <p className="text-xs font-medium text-destructive">{error}</p>}
      {files.length > 0 && (
        <ul className="space-y-1.5">
          {files.map((f, i) => (
            <li
              key={`${f.name}-${i}`}
              className="flex items-center justify-between gap-3 rounded-lg bg-sand-100 px-3 py-2 text-sm"
            >
              <span className="truncate">{f.name}</span>
              <button
                type="button"
                onClick={() => setFiles(files.filter((_, j) => j !== i))}
                className="text-ink-500 hover:text-destructive"
                aria-label={`Remove ${f.name}`}
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function SubmitRow({
  pending,
  label,
  status,
}: {
  pending: boolean;
  label: string;
  status: Status;
}) {
  return (
    <div className="space-y-3">
      {status.state === "error" && (
        <p
          role="alert"
          className="rounded-xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
        >
          {status.message}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-orange-500 px-8 font-semibold text-ink-950 shadow-[0_10px_30px_-12px_rgb(253_102_0/0.8)] transition-colors hover:bg-orange-400 disabled:opacity-60 sm:w-auto"
      >
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {pending ? "Sending…" : label}
      </button>
    </div>
  );
}

export function SuccessPanel({
  reference,
  title,
  children,
}: {
  reference: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      role="status"
      className="rounded-3xl border border-sand-200 bg-white p-8 text-center shadow-soft sm:p-12"
    >
      <CheckCircle2 className="mx-auto size-12 text-success" aria-hidden />
      <h2 className="mt-5 text-2xl font-extrabold text-ink-950">{title}</h2>
      {reference !== "RECEIVED" && (
        <p className="mt-3 text-ink-700">
          Your reference number is <strong className="font-mono text-ink-950">{reference}</strong>.
        </p>
      )}
      <div className="mt-3 text-sm leading-relaxed text-muted-foreground">{children}</div>
      <Link
        href="/shop"
        className="mt-8 inline-flex h-11 items-center rounded-full bg-ink-900 px-6 text-sm font-semibold text-white hover:bg-ink-800"
      >
        Browse products
      </Link>
    </div>
  );
}
