// Sends through a provider's web API (no extra packages). Add a provider by adding a case to buildRequest.

export const EMAIL_PROVIDERS = ["resend", "brevo"] as const;
export type EmailProvider = (typeof EMAIL_PROVIDERS)[number];

export interface MailMessage { from: string; to: string[]; replyTo?: string; subject: string; html: string; text: string }
export interface EmailConfig { provider: EmailProvider; apiKey: string; from: string }

/** "AARVEX <orders@aarvex.com>" -> { name, email }. Also accepts a bare address. Null when it isn't valid. */
export function parseFrom(from: string): { name?: string; email: string } | null {
  const m = from.trim().match(/^(?:"?([^"<]*?)"?\s*)?<([^<>\s@]+@[^<>\s@]+\.[^<>\s@]+)>$/) ?? from.trim().match(/^()([^<>\s@]+@[^<>\s@]+\.[^<>\s@]+)$/);
  return m ? { name: m[1]?.trim() || undefined, email: m[2] } : null;
}

/** Reads the email settings. Null means email isn't set up (the store still works, it just doesn't send). */
export function emailConfig(env: Record<string, string | undefined>): EmailConfig | null {
  const provider = env.EMAIL_PROVIDER?.trim().toLowerCase();
  const apiKey = env.EMAIL_API_KEY?.trim();
  const from = env.EMAIL_FROM?.trim();
  if (!provider || !apiKey || !from || !(EMAIL_PROVIDERS as readonly string[]).includes(provider) || !parseFrom(from)) return null;
  return { provider: provider as EmailProvider, apiKey, from };
}

/** The HTTP request that delivers one message with the chosen provider. */
export function buildRequest(cfg: EmailConfig, m: MailMessage): { url: string; init: RequestInit } {
  if (cfg.provider === "resend") {
    return {
      url: "https://api.resend.com/emails",
      init: {
        method: "POST",
        headers: { Authorization: `Bearer ${cfg.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: m.from, to: m.to, subject: m.subject, html: m.html, text: m.text, ...(m.replyTo && { reply_to: m.replyTo }) }),
      },
    };
  }
  const sender = parseFrom(m.from)!;
  return {
    url: "https://api.brevo.com/v3/smtp/email",
    init: {
      method: "POST",
      headers: { "api-key": cfg.apiKey, "Content-Type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        sender: { email: sender.email, ...(sender.name && { name: sender.name }) },
        to: m.to.map((email) => ({ email })),
        subject: m.subject, htmlContent: m.html, textContent: m.text,
        ...(m.replyTo && { replyTo: { email: m.replyTo } }),
      }),
    },
  };
}
