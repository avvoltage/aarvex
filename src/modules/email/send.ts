import "server-only";
import { db } from "@/lib/db";
import { STORE } from "@/constants/store-info";
import { siteUrl } from "@/lib/site-url";
import { buildRequest, emailConfig, type MailMessage } from "./providers";
import { renderEmail, type EmailContent } from "./render";

export interface SendArgs { to: string | string[]; template: string; content: EmailContent; orderId?: string }

/**
 * Renders and sends one email, and records the outcome. Never throws: a failed email must not break an order.
 * If email isn't set up, nothing is sent and the attempt is logged as SKIPPED.
 */
export async function sendEmail({ to, template, content, orderId }: SendArgs): Promise<"SENT" | "FAILED" | "SKIPPED"> {
  const recipients = (Array.isArray(to) ? to : [to]).map((t) => t.trim()).filter(Boolean);
  if (!recipients.length) return "SKIPPED";
  const { subject, html, text } = renderEmail(content, { ...STORE, logoUrl: `${siteUrl()}/logo-email.png` });
  const cfg = emailConfig(process.env);

  let status: "SENT" | "FAILED" | "SKIPPED" = "SKIPPED";
  let error: string | undefined;
  if (cfg) {
    const msg: MailMessage = { from: cfg.from, to: recipients, replyTo: STORE.supportEmail || undefined, subject, html, text };
    const { url, init } = buildRequest(cfg, msg);
    try {
      const res = await fetch(url, { ...init, signal: AbortSignal.timeout(10_000) });
      if (res.ok) status = "SENT";
      else { status = "FAILED"; error = `${res.status} ${(await res.text()).slice(0, 200)}`; }
    } catch (e) {
      status = "FAILED";
      error = (e as Error).message?.slice(0, 200);
    }
  }
  if (status === "FAILED") console.error(`Email "${template}" failed:`, error);

  try {
    await db.emailLog.createMany({ data: recipients.map((r) => ({ to: r, template, subject, orderId, status, error })) });
  } catch (e) {
    console.error("Couldn't record the email log", e);
  }
  return status;
}
