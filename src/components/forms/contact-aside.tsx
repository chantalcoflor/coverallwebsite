import { Clock, Mail, MapPin, MessageCircle, Phone, Smartphone } from "lucide-react";

import { site } from "@/config/site";
import { whatsappUrl } from "@/lib/whatsapp";

/** Contact details shown beside every inquiry form. */
export function ContactAside({ children }: { children?: React.ReactNode }) {
  return (
    <aside className="space-y-6">
      {children}
      <div className="rounded-3xl bg-ink-900 p-7 text-ink-100">
        <h2 className="text-lg font-bold text-white">Prefer to talk?</h2>
        <ul className="mt-5 space-y-4 text-sm">
          <li className="flex gap-3">
            <Phone className="mt-0.5 size-4 shrink-0 text-orange-400" aria-hidden />
            <span className="flex flex-col gap-1">
              <span className="text-xs text-ink-300">Landline</span>
              {site.contact.telephones.map((p) => (
                <a
                  key={p.e164}
                  href={`tel:${p.e164}`}
                  className="font-semibold text-white hover:underline"
                >
                  {p.display}
                </a>
              ))}
            </span>
          </li>
          <li className="flex gap-3">
            <Smartphone className="mt-0.5 size-4 shrink-0 text-orange-400" aria-hidden />
            <span className="flex flex-col gap-1.5">
              <span className="text-xs text-ink-300">Mobile — call, text or WhatsApp</span>
              {site.contact.mobiles.map((p) => (
                <span key={p.e164} className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <a href={`tel:${p.e164}`} className="font-semibold text-white hover:underline">
                    {p.display}
                  </a>
                  <a
                    href={whatsappUrl(p.e164)}
                    target="_blank"
                    rel="noopener"
                    aria-label={`WhatsApp ${p.display}`}
                    className="inline-flex items-center gap-1 rounded-full bg-[#25D366] px-2 py-0.5 text-[0.6875rem] font-bold text-ink-950 hover:bg-[#3ee27a] focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                  >
                    <MessageCircle className="size-3" aria-hidden />
                    WhatsApp
                  </a>
                </span>
              ))}
            </span>
          </li>
          <li className="flex gap-3">
            <Mail className="mt-0.5 size-4 shrink-0 text-orange-400" aria-hidden />
            <a href={`mailto:${site.contact.email}`} className="break-all hover:underline">
              {site.contact.email}
            </a>
          </li>
          <li className="flex gap-3">
            <MapPin className="mt-0.5 size-4 shrink-0 text-orange-400" aria-hidden />
            {site.address.full}
          </li>
          <li className="flex gap-3">
            <Clock className="mt-0.5 size-4 shrink-0 text-orange-400" aria-hidden />
            {site.hours.display}
          </li>
        </ul>
      </div>
    </aside>
  );
}
