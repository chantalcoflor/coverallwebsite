/** WhatsApp chat link for a number in E.164 form ("+639173624701" → "https://wa.me/639173624701"). */
export function whatsappUrl(e164: string): string {
  return `https://wa.me/${e164.replace(/[^\d]/g, "")}`;
}
