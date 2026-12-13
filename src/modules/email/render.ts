import { esc } from "./escape";

export interface EmailContent {
  subject: string;
  heading: string;
  paragraphs: string[];
  items?: { name: string; quantity: number; total: string }[];
  rows?: [label: string, value: string][];
  cta?: { label: string; url: string };
  after?: string[];
}

export interface StoreContact { name: string; supportEmail?: string; supportPhone?: string; /** Full web address of the logo image. Without it the store name is shown as text. */ logoUrl?: string }

const ACCENT = "#9381FF";

/** Turns a content description into an HTML email (inline styles, works in Gmail and Outlook) and a plain-text copy. */
export function renderEmail(c: EmailContent, store: StoreContact): { subject: string; html: string; text: string } {
  const p = (t: string) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#2b3340">${esc(t)}</p>`;
  const items = c.items?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 16px;border-top:1px solid #e5e8ec">${c.items
        .map((i) => `<tr><td style="padding:10px 0;border-bottom:1px solid #e5e8ec;font-size:15px;color:#2b3340">${esc(i.name)} <span style="color:#7a8494">× ${i.quantity}</span></td><td align="right" style="padding:10px 0;border-bottom:1px solid #e5e8ec;font-size:15px;color:#2b3340;white-space:nowrap">${esc(i.total)}</td></tr>`)
        .join("")}</table>`
    : "";
  const rows = c.rows?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px">${c.rows
        .map(([k, v]) => `<tr><td style="padding:4px 0;font-size:14px;color:#7a8494;vertical-align:top;width:38%">${esc(k)}</td><td style="padding:4px 0;font-size:14px;color:#2b3340">${esc(v)}</td></tr>`)
        .join("")}</table>`
    : "";
  const cta = c.cta
    ? `<p style="margin:6px 0 20px"><a href="${esc(c.cta.url)}" style="display:inline-block;background:${ACCENT};color:#0E0F18;font-weight:700;font-size:15px;text-decoration:none;padding:12px 24px;border-radius:10px">${esc(c.cta.label)}</a></p>`
    : "";
  const contact = [store.supportPhone, store.supportEmail].filter(Boolean).join(" · ");

  const html = `<!doctype html><html lang="en"><body style="margin:0;background:#f3f4f6;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td style="background:#13141C;padding:16px 28px;font-size:20px;font-weight:800;letter-spacing:1px;color:#F5F7FA">${store.logoUrl ? `<img src="${esc(store.logoUrl)}" alt="${esc(store.name)}" height="40" style="display:block;height:40px;width:auto;border:0">` : esc(store.name)}</td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#0B0D10">${esc(c.heading)}</h1>
${c.paragraphs.map(p).join("")}${items}${rows}${cta}${(c.after ?? []).map(p).join("")}
</td></tr>
<tr><td style="padding:18px 28px;border-top:1px solid #e5e8ec;font-size:12px;line-height:1.5;color:#7a8494">${esc(store.name)}${contact ? ` · ${esc(contact)}` : ""}<br>You are receiving this because of an order or account at ${esc(store.name)}.</td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    c.heading, "", ...c.paragraphs, "",
    ...(c.items ?? []).map((i) => `- ${i.name} x ${i.quantity}: ${i.total}`), ...(c.items?.length ? [""] : []),
    ...(c.rows ?? []).map(([k, v]) => `${k}: ${v}`), ...(c.rows?.length ? [""] : []),
    ...(c.cta ? [`${c.cta.label}: ${c.cta.url}`, ""] : []),
    ...(c.after ?? []).flatMap((a) => [a, ""]),
    `${store.name}${contact ? ` · ${contact}` : ""}`,
  ].join("\n");

  return { subject: c.subject, html, text };
}
