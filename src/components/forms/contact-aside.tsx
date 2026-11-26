import { Clock, Mail, MapPin, Phone } from "lucide-react";

import { site } from "@/config/site";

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
              {[...site.contact.telephones, ...site.contact.mobiles].map((p) => (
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
            {/* TODO: client to confirm office hours */}
            Monday to Saturday, 8:00 AM – 5:00 PM
          </li>
        </ul>
      </div>
    </aside>
  );
}
