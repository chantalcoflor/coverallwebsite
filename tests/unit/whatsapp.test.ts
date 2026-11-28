import { describe, expect, it } from "vitest";

import { site } from "@/config/site";
import { whatsappUrl } from "@/lib/whatsapp";

describe("WhatsApp links", () => {
  it("turns E.164 numbers into wa.me links", () => {
    expect(whatsappUrl("+639270281522")).toBe("https://wa.me/639270281522");
  });
  it("every mobile is a valid PH mobile in E.164 and matches its display", () => {
    for (const m of site.contact.mobiles) {
      expect(m.e164).toMatch(/^\+639\d{9}$/);
      expect(m.display.replace(/\D/g, "")).toBe(m.e164.replace(/\D/g, ""));
    }
    expect(site.contact.mobiles.map((m) => m.display)).toContain("+63 927 028 1522");
    expect(site.contact.mobiles.map((m) => m.display)).not.toContain("+63 947 576 8450");
  });
});
