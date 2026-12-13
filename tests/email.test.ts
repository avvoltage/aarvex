import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const sendEmail = vi.fn(async (_args: unknown) => "SENT");
vi.mock("@/modules/email/send", () => ({ sendEmail }));
vi.mock("next/server", () => ({ after: (fn: () => unknown) => fn() }));

const order = {
  id: "o1", orderNumber: "AX-12345678", customerName: "Rafi <script>alert(1)</script> Ahmed", customerEmail: "rafi@example.com", zone: "INSIDE_DHAKA",
  addressLine: "House 12, Road 4", area: "Mirpur 10", district: "Dhaka", subtotal: "6480.00", discount: "0.00", shippingFee: "60.00", total: "6540.00",
  items: [{ name: "Nova X1 Headphones", quantity: 1, lineTotal: "4990.00" }, { name: "Viper Mouse", quantity: 1, lineTotal: "1490.00" }],
  payments: [{ method: "BKASH", transactionId: "8N7A6D5EE4" }],
};
const db = {
  order: { findUnique: vi.fn(async () => order) },
  deliveryRule: { findUnique: vi.fn(async () => ({ minDays: 1, maxDays: 2 })) },
  payment: { findUnique: vi.fn(async () => ({ orderId: "o1", amount: "6540.00", note: "Amount doesn’t match", transactionId: "8N7A6D5EE4" })) },
};
vi.mock("@/lib/db", () => ({ db }));

import { emailConfig, buildRequest, parseFrom } from "@/modules/email/providers";
import { renderEmail } from "@/modules/email/render";
import * as t from "@/modules/email/templates";
import { validateEnv } from "@/lib/env";

const store = { name: "AARVEX", supportEmail: "help@aarvex.com", supportPhone: "01700000000" };
const data: t.OrderEmailData = {
  orderNumber: "AX-12345678", customerName: "Rafi Ahmed", items: [{ name: "Nova X1 Headphones", quantity: 1, lineTotal: 4990 }],
  subtotal: 4990, discount: 0, shippingFee: 60, total: 5050, zoneLabel: "Inside Dhaka", etaText: "1–2 days", address: "House 12, Mirpur 10, Dhaka",
  methodLabel: "bKash", isCod: false, transactionId: "8N7A6D5EE4", siteUrl: "https://aarvex.com",
};

describe("renderEmail", () => {
  it("escapes customer-controlled text so it can't inject markup", () => {
    const { html, text } = renderEmail(t.orderPlaced({ ...data, customerName: '<img src=x onerror=alert(1)>', address: '"><script>x</script>' }), store);
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;script&gt;");
    expect(text).toContain("script"); // plain text keeps the raw words, but plain text can't run anything
  });
  it("produces both an HTML and a plain-text version with the key facts", () => {
    const { html, text, subject } = renderEmail(t.orderPlaced(data), store);
    expect(subject).toBe("We received your order AX-12345678");
    for (const body of [html, text]) { expect(body).toContain("AX-12345678"); expect(body).toContain("৳5,050"); }
    expect(html).toContain("https://aarvex.com/order/AX-12345678");
    expect(text).toContain("View your order: https://aarvex.com/order/AX-12345678");
  });
});

describe("customer email wording", () => {
  it("tells Cash on Delivery customers to keep cash ready, and mobile payers that we'll verify", () => {
    expect(t.orderPlaced({ ...data, isCod: true, methodLabel: "Cash on Delivery", transactionId: null }).paragraphs.join(" ")).toContain("cash");
    const mobile = t.orderPlaced(data).paragraphs.join(" ");
    expect(mobile).toContain("8N7A6D5EE4");
    expect(mobile).toContain("check each payment by hand");
  });
  it("has a message for each status that gets an email", () => {
    for (const s of t.STATUS_MAILS) expect(t.orderStatus(data, s as t.StatusMail).subject).toContain("AX-12345678");
    expect(t.orderStatus(data, "DELIVERED").cta?.url).toBe("https://aarvex.com/account/reviews");
  });
  it("shows the rejection reason and how to fix it", () => {
    const e = t.paymentRejected({ ...data, amount: 5050, note: "Amount doesn’t match" });
    expect(e.paragraphs.join(" ")).toContain("Amount doesn’t match");
    expect(e.cta?.url).toBe("https://aarvex.com/account/orders");
  });
  it("links staff straight to the right admin page", () => {
    expect(t.staffOrderAlert(data, "new", "https://aarvex.com").cta?.url).toBe("https://aarvex.com/admin/payments");
    expect(t.staffOrderAlert({ ...data, isCod: true, methodLabel: "Cash on Delivery" }, "new", "https://aarvex.com").cta?.url).toBe("https://aarvex.com/admin/orders/AX-12345678");
  });
  it("invites staff to sign in, without a secret link", () => {
    const e = t.staffInvite({ name: "Sabbir Khan", roleName: "Inventory Manager", invitedBy: "owner@aarvex.com", siteUrl: "https://aarvex.com", days: 7 });
    expect(e.cta?.url).toBe("https://aarvex.com/sign-in");
    expect(e.paragraphs.join(" ")).toContain("7 days");
  });
});

describe("providers", () => {
  const msg = { from: "AARVEX <orders@aarvex.com>", to: ["a@b.co"], replyTo: "help@aarvex.com", subject: "Hi", html: "<p>x</p>", text: "x" };
  it("understands sender formats", () => {
    expect(parseFrom("AARVEX <orders@aarvex.com>")).toEqual({ name: "AARVEX", email: "orders@aarvex.com" });
    expect(parseFrom('"AARVEX Store" <orders@aarvex.com>')).toEqual({ name: "AARVEX Store", email: "orders@aarvex.com" });
    expect(parseFrom("orders@aarvex.com")).toEqual({ name: undefined, email: "orders@aarvex.com" });
    expect(parseFrom("not an address")).toBeNull();
  });
  it("is off unless all three settings are valid", () => {
    expect(emailConfig({})).toBeNull();
    expect(emailConfig({ EMAIL_PROVIDER: "resend", EMAIL_API_KEY: "k" })).toBeNull();
    expect(emailConfig({ EMAIL_PROVIDER: "mailchimp", EMAIL_API_KEY: "k", EMAIL_FROM: "a@b.co" })).toBeNull();
    expect(emailConfig({ EMAIL_PROVIDER: "Resend", EMAIL_API_KEY: "k", EMAIL_FROM: "A <a@b.co>" })).toMatchObject({ provider: "resend" });
  });
  it("builds a Resend request", () => {
    const { url, init } = buildRequest({ provider: "resend", apiKey: "KEY", from: msg.from }, msg);
    expect(url).toBe("https://api.resend.com/emails");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer KEY");
    expect(JSON.parse(init.body as string)).toMatchObject({ from: msg.from, to: ["a@b.co"], reply_to: "help@aarvex.com", subject: "Hi" });
  });
  it("builds a Brevo request", () => {
    const { url, init } = buildRequest({ provider: "brevo", apiKey: "KEY", from: msg.from }, msg);
    expect(url).toBe("https://api.brevo.com/v3/smtp/email");
    expect((init.headers as Record<string, string>)["api-key"]).toBe("KEY");
    expect(JSON.parse(init.body as string)).toMatchObject({ sender: { email: "orders@aarvex.com", name: "AARVEX" }, to: [{ email: "a@b.co" }], htmlContent: "<p>x</p>", replyTo: { email: "help@aarvex.com" } });
  });
  it("never puts the API key in the message body", () => {
    expect(buildRequest({ provider: "resend", apiKey: "SECRETKEY", from: msg.from }, msg).init.body).not.toContain("SECRETKEY");
  });
});

describe("email settings check", () => {
  const good = { DATABASE_URL: "x", AUTH_SECRET: "x".repeat(32), AUTH_GOOGLE_ID: "i", AUTH_GOOGLE_SECRET: "s", NEXT_PUBLIC_SITE_URL: "https://aarvex.com" };
  it("allows email to be left off, or fully set", () => {
    expect(validateEnv(good)).toEqual([]);
    expect(validateEnv({ ...good, EMAIL_PROVIDER: "brevo", EMAIL_API_KEY: "k", EMAIL_FROM: "AARVEX <o@aarvex.com>" })).toEqual([]);
  });
  it("rejects half-set, unknown-provider and bad-sender settings", () => {
    expect(validateEnv({ ...good, EMAIL_API_KEY: "k" })[0]).toContain("EMAIL_");
    expect(validateEnv({ ...good, EMAIL_PROVIDER: "x", EMAIL_API_KEY: "k", EMAIL_FROM: "o@aarvex.com" })[0]).toContain("resend or brevo");
    expect(validateEnv({ ...good, EMAIL_PROVIDER: "resend", EMAIL_API_KEY: "k", EMAIL_FROM: "nope" })[0]).toContain("EMAIL_FROM");
  });
});

describe("notifications", () => {
  beforeEach(() => { sendEmail.mockClear(); delete process.env.ORDER_NOTIFY_EMAIL; });

  it("emails the customer, and the shop owner when alert addresses are set", async () => {
    process.env.ORDER_NOTIFY_EMAIL = "owner@aarvex.com, bad address, finance@aarvex.com";
    const { notifyOrderPlaced } = await import("@/modules/email/notify");
    await notifyOrderPlaced("AX-12345678");
    const calls = sendEmail.mock.calls.map((c) => c[0] as unknown as { to: unknown; template: string });
    expect(calls[0]).toMatchObject({ to: "rafi@example.com", template: "order_placed" });
    expect(calls[1]).toMatchObject({ to: ["owner@aarvex.com", "finance@aarvex.com"], template: "staff_new_order" });
  });
  it("sends only the customer email when no alert address is set", async () => {
    const { notifyOrderPlaced } = await import("@/modules/email/notify");
    await notifyOrderPlaced("AX-12345678");
    expect(sendEmail).toHaveBeenCalledTimes(1);
  });
  it("doesn't email for internal status steps", async () => {
    const { notifyOrderStatus } = await import("@/modules/email/notify");
    await notifyOrderStatus("o1", "PROCESSING");
    await notifyOrderStatus("o1", "RETURNED");
    expect(sendEmail).not.toHaveBeenCalled();
    await notifyOrderStatus("o1", "SHIPPED");
    expect(sendEmail.mock.calls[0][0]).toMatchObject({ template: "order_shipped", to: "rafi@example.com" });
  });
  it("sends the rejection reason from the payment record", async () => {
    const { notifyPaymentDecision } = await import("@/modules/email/notify");
    await notifyPaymentDecision("p1", "REJECT");
    const sent = sendEmail.mock.calls[0][0] as unknown as { template: string; content: { paragraphs: string[] } };
    expect(sent.template).toBe("payment_rejected");
    expect(sent.content.paragraphs.join(" ")).toContain("Amount doesn’t match");
  });
});
