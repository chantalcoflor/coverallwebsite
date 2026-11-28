"use client";

import { Bot, Mail, MessageCircle, Phone, Send, Smartphone, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { site } from "@/config/site";
import type { ChatAnswer, ChatLink } from "@/lib/chat/engine";
import { cn } from "@/lib/utils";
import { whatsappUrl } from "@/lib/whatsapp";

interface Message {
  from: "bot" | "user";
  text: string;
  links?: ChatLink[];
  suggestions?: string[];
  unknown?: boolean;
}

const STORAGE_KEY = "cppmi-chat-v1";
const WELCOME: Message = {
  from: "bot",
  text: "Hi! I'm the COVERALL assistant. I answer from our product data sheets, price list and company information. What would you like to know?",
  suggestions: [
    "How long is delivery?",
    "How much is Roofing Paint RP100?",
    "What do you recommend for a leaking roof deck?",
    "How can I pay?",
    "How do I become an agent?",
  ],
};

/**
 * Floating "Message us" button (bottom-right) → auto-answer assistant. Answers come from
 * /api/chat (our own catalog, data sheets and policies only). Email / call / contact form
 * stay one tap away for people who want to talk to the team directly.
 */
export function ChatButtons() {
  const [open, setOpen] = useState(false);
  // The conversation is kept for this browser tab. (The panel starts closed, so restoring it
  // here can't cause a hydration mismatch.)
  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      const saved = typeof window !== "undefined" ? sessionStorage.getItem(STORAGE_KEY) : null;
      return saved ? (JSON.parse(saved) as Message[]) : [WELCOME];
    } catch {
      return [WELCOME];
    }
  });
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      /* private mode */
    }
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function close() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  async function ask(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    setInput("");
    setMessages((m) => [...m, { from: "user", text: q }]);
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: q }),
      });
      const data = (await res.json()) as ChatAnswer & { error?: string };
      setMessages((m) => [
        ...m,
        data.error
          ? { from: "bot", text: data.error, unknown: true }
          : {
              from: "bot",
              text: data.text,
              links: data.links,
              suggestions: data.suggestions,
              unknown: data.unknown,
            },
      ]);
    } catch {
      setMessages((m) => [
        ...m,
        {
          from: "bot",
          text: `Sorry, I can't connect right now. Please call ${site.contact.telephone.display} or email ${site.contact.email}.`,
          unknown: true,
        },
      ]);
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  return (
    <>
      {open && (
        <section
          role="dialog"
          aria-labelledby={titleId}
          className="fixed inset-0 z-50 flex flex-col bg-white shadow-lift sm:inset-auto sm:right-6 sm:bottom-24 sm:h-[min(38rem,calc(100dvh-8rem))] sm:w-[24rem] sm:rounded-3xl sm:ring-1 sm:ring-ink-950/10 print:hidden"
        >
          {/* header */}
          <header className="flex items-center gap-3 border-b border-sand-200 bg-ink-950 px-4 py-3 text-white sm:rounded-t-3xl">
            <span className="flex size-9 items-center justify-center rounded-full bg-orange-500 text-ink-950">
              <Bot className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="text-sm font-bold">
                COVERALL Assistant
              </h2>
              <p className="truncate text-xs text-ink-200">
                Automatic answers · our team is a call away
              </p>
            </div>
            <button
              type="button"
              onClick={close}
              className="flex size-9 items-center justify-center rounded-full text-white hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:outline-none"
              aria-label="Close chat"
            >
              <X className="size-5" aria-hidden />
            </button>
          </header>

          {/* messages */}
          <div
            ref={listRef}
            className="flex-1 space-y-3 overflow-y-auto bg-ivory px-4 py-4"
            aria-live="polite"
            aria-busy={busy}
          >
            {messages.map((m, i) => (
              <div
                key={i}
                className={cn("flex", m.from === "user" ? "justify-end" : "justify-start")}
              >
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                    m.from === "user"
                      ? "rounded-br-md bg-ink-900 text-white"
                      : "rounded-bl-md bg-white text-ink-950 ring-1 ring-sand-200",
                  )}
                >
                  <p className="whitespace-pre-line">{m.text}</p>
                  {m.links && m.links.length > 0 && (
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {m.links.map((l) => (
                        <li key={l.href + l.label}>
                          <ChatLinkChip link={l} onNavigate={() => setOpen(false)} />
                        </li>
                      ))}
                    </ul>
                  )}
                  {m.suggestions && m.suggestions.length > 0 && i === messages.length - 1 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {m.suggestions.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => ask(s)}
                          className="rounded-full bg-orange-50 px-3 py-1.5 text-left text-xs font-semibold text-ink-950 ring-1 ring-orange-200 hover:bg-orange-100 focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:outline-none"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {busy && (
              <p className="flex items-center gap-1.5 text-xs text-ink-800" role="status">
                <span className="size-1.5 animate-bounce rounded-full bg-ink-500" />
                <span className="size-1.5 animate-bounce rounded-full bg-ink-500 [animation-delay:120ms]" />
                <span className="size-1.5 animate-bounce rounded-full bg-ink-500 [animation-delay:240ms]" />
                <span className="sr-only">Assistant is typing</span>
              </p>
            )}
          </div>

          {/* input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void ask(input);
            }}
            className="flex items-center gap-2 border-t border-sand-200 bg-white px-3 py-3"
          >
            <label htmlFor={`${titleId}-q`} className="sr-only">
              Your question
            </label>
            <input
              id={`${titleId}-q`}
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={500}
              autoComplete="off"
              placeholder="Ask about a product, price, delivery…"
              className="h-11 min-w-0 flex-1 rounded-full border border-sand-300 bg-white px-4 text-sm text-ink-950 outline-none placeholder:text-ink-500 focus:border-orange-500 focus:ring-3 focus:ring-orange-500/20"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-orange-500 text-ink-950 transition-colors hover:bg-orange-400 focus-visible:ring-3 focus-visible:ring-orange-500/40 focus-visible:outline-none disabled:bg-sand-200 disabled:text-ink-500"
              aria-label="Send"
            >
              <Send className="size-4" aria-hidden />
            </button>
          </form>

          {/* talk to a person */}
          <div className="border-t border-sand-200 bg-sand-100 px-4 py-2.5 text-xs text-ink-800 sm:rounded-b-3xl">
            <p className="font-semibold text-ink-950">More questions? Talk to us directly:</p>
            <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
              <a
                href={`mailto:${site.contact.email}`}
                className="inline-flex items-center gap-1 font-semibold text-ink-950 underline-offset-2 hover:underline"
              >
                <Mail className="size-3.5 text-orange-700" aria-hidden /> Email us
              </a>
              <a
                href={`tel:${site.contact.telephone.e164}`}
                className="inline-flex items-center gap-1 font-semibold text-ink-950 underline-offset-2 hover:underline"
              >
                <Phone className="size-3.5 text-orange-700" aria-hidden /> Call{" "}
                {site.contact.telephone.display}
              </a>
              {site.contact.mobiles[0] && (
                <a
                  href={whatsappUrl(site.contact.mobiles[0].e164)}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex items-center gap-1 font-semibold text-ink-950 underline-offset-2 hover:underline"
                >
                  <Smartphone className="size-3.5 text-orange-700" aria-hidden /> WhatsApp
                </a>
              )}
              <Link
                href="/contact#message"
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-1 font-semibold text-ink-950 underline-offset-2 hover:underline"
              >
                <MessageCircle className="size-3.5 text-orange-700" aria-hidden /> Send a message
              </Link>
            </p>
          </div>
        </section>
      )}

      <button
        ref={buttonRef}
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={cn(
          "fixed right-4 bottom-4 z-40 flex h-12 items-center gap-2 rounded-full bg-ink-900 pr-5 pl-4 text-sm font-semibold text-white shadow-lift transition-transform hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-orange-500/50 focus-visible:outline-none sm:right-6 sm:bottom-6 print:hidden",
          open && "max-sm:hidden",
        )}
      >
        {open ? (
          <X className="size-5 text-orange-400" aria-hidden />
        ) : (
          <MessageCircle className="size-5 text-orange-400" aria-hidden />
        )}
        Message us
      </button>
    </>
  );
}

function ChatLinkChip({ link, onNavigate }: { link: ChatLink; onNavigate: () => void }) {
  const cls =
    "inline-flex items-center rounded-full bg-ink-950 px-3 py-1.5 text-xs font-semibold text-white hover:bg-ink-800 focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:outline-none";
  if (/^(mailto|tel):/.test(link.href) || /\.pdf$/i.test(link.href))
    return (
      <a
        href={link.href}
        className={cls}
        {...(/\.pdf$/i.test(link.href) ? { target: "_blank", rel: "noopener" } : {})}
      >
        {link.label}
      </a>
    );
  return (
    <Link href={link.href} className={cls} onClick={onNavigate}>
      {link.label}
    </Link>
  );
}
