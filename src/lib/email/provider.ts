import "server-only";

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { env, isEmailConfigured } from "@/lib/env";

/**
 * Email transport behind one interface. Gmail SMTP (Nodemailer) or Resend in production;
 * in development without credentials, emails are written to storage/emails/ for preview
 * instead of being sent.
 */
export interface EmailAttachment {
  filename: string;
  content: Buffer;
  contentType: string;
}

export interface OutgoingEmail {
  to: string;
  cc?: string | null;
  replyTo?: string | null;
  subject: string;
  html: string;
  text?: string | null;
  attachments?: EmailAttachment[];
}

export interface EmailProvider {
  readonly name: string;
  send(email: OutgoingEmail): Promise<{ messageId: string | null }>;
}

class SmtpProvider implements EmailProvider {
  readonly name = "smtp";
  async send(email: OutgoingEmail) {
    const nodemailer = await import("nodemailer");
    const e = env();
    const transport = nodemailer.createTransport({
      host: e.SMTP_HOST,
      port: e.SMTP_PORT,
      secure: e.SMTP_PORT === 465,
      auth: { user: e.SMTP_USER, pass: e.SMTP_PASSWORD },
      connectionTimeout: 15_000,
      socketTimeout: 30_000,
    });
    const info = await transport.sendMail({
      from: e.EMAIL_FROM,
      to: email.to,
      cc: email.cc ?? undefined,
      replyTo: email.replyTo ?? undefined,
      subject: email.subject,
      html: email.html,
      text: email.text ?? undefined,
      attachments: email.attachments?.map((a) => ({
        filename: a.filename,
        content: a.content,
        contentType: a.contentType,
      })),
    });
    return { messageId: info.messageId ?? null };
  }
}

class ResendProvider implements EmailProvider {
  readonly name = "resend";
  async send(email: OutgoingEmail) {
    const e = env();
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${e.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: e.EMAIL_FROM,
        to: email.to.split(",").map((s) => s.trim()),
        cc: email.cc ? email.cc.split(",").map((s) => s.trim()) : undefined,
        reply_to: email.replyTo ?? undefined,
        subject: email.subject,
        html: email.html,
        text: email.text ?? undefined,
        attachments: email.attachments?.map((a) => ({
          filename: a.filename,
          content: a.content.toString("base64"),
        })),
      }),
      signal: AbortSignal.timeout(20_000),
    });
    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!res.ok) throw new Error(`Resend ${res.status}: ${body.message ?? "send failed"}`);
    return { messageId: body.id ?? null };
  }
}

/** Development only: saves each email as an .html file (+ attachments) for preview. */
class FileProvider implements EmailProvider {
  readonly name = "file";
  async send(email: OutgoingEmail) {
    const dir = join(process.cwd(), "storage", "emails");
    await mkdir(dir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const base = `${stamp}-${email.subject.replace(/[^a-z0-9]+/gi, "-").slice(0, 60)}`;
    const header = `<!-- To: ${email.to}${email.cc ? ` | Cc: ${email.cc}` : ""} | Subject: ${email.subject} -->\n`;
    await writeFile(join(dir, `${base}.html`), header + email.html);
    for (const a of email.attachments ?? []) {
      await writeFile(join(dir, `${base}-${a.filename}`), a.content);
    }
    return { messageId: `file:${base}` };
  }
}

export function getEmailProvider(): EmailProvider | null {
  if (isEmailConfigured()) {
    return env().EMAIL_PROVIDER === "resend" ? new ResendProvider() : new SmtpProvider();
  }
  return env().NODE_ENV === "production" ? null : new FileProvider();
}

export function companyRecipients(): string {
  return env()
    .EMAIL_COMPANY_RECIPIENTS.split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .join(", ");
}
