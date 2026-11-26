"use client";

import { CheckCircle2, CreditCard, Loader2, Paperclip, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { payOnlineAction, uploadProofAction } from "./actions";

export function PayNowButton({ token, amount }: { token: string; amount: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="mt-4">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const res = await payOnlineAction(token);
            if (res && !res.ok) setError(res.error);
          })
        }
        className="inline-flex h-12 items-center gap-2 rounded-full bg-orange-500 px-7 font-semibold text-ink-950 shadow-[0_10px_30px_-12px_rgb(253_102_0/0.8)] hover:bg-orange-400 disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <CreditCard className="size-4" aria-hidden />
        )}
        {pending ? "Opening PayMongo…" : `Pay ${amount} now`}
      </button>
      <p className="mt-2 text-xs text-ink-700">
        GCash, Maya, cards, QR Ph or online banking — via PayMongo.
      </p>
      {error && <p className="mt-2 text-sm font-medium text-destructive">{error}</p>}
    </div>
  );
}

export function ProofUpload({ token }: { token: string }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  return (
    <form
      className="mt-5 rounded-2xl bg-white p-4 ring-1 ring-orange-200"
      onSubmit={(e) => {
        e.preventDefault();
        if (!file) return setMessage({ ok: false, text: "Choose a photo or PDF first." });
        if (file.size > 5 * 1024 * 1024)
          return setMessage({ ok: false, text: "The file is larger than 5 MB." });
        const fd = new FormData();
        fd.set("proof", file);
        start(async () => {
          const res = await uploadProofAction(token, fd);
          if (res.ok) {
            setMessage({ ok: true, text: "Thank you! We'll verify your payment and email you." });
            setFile(null);
            router.refresh();
          } else setMessage({ ok: false, text: res.error });
        });
      }}
    >
      <p className="font-semibold text-ink-950">Upload your proof of payment</p>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="flex flex-1 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-sand-300 px-4 py-3 text-sm text-ink-700 hover:border-orange-500">
          <Paperclip className="size-4 text-orange-700" aria-hidden />
          <span className="truncate">{file ? file.name : "Choose a photo or PDF (max 5 MB)"}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="sr-only"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </label>
        <button
          type="submit"
          disabled={pending || !file}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-ink-900 px-5 text-sm font-semibold text-white hover:bg-ink-800 disabled:opacity-50"
        >
          {pending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Upload className="size-4" aria-hidden />
          )}
          Upload
        </button>
      </div>
      {message && (
        <p
          className={`mt-3 flex items-center gap-2 text-sm font-medium ${message.ok ? "text-success" : "text-destructive"}`}
        >
          {message.ok && <CheckCircle2 className="size-4" aria-hidden />}
          {message.text}
        </p>
      )}
    </form>
  );
}
