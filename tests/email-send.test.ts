import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
// vi.mock is hoisted above other code, so the shared mock must be created with vi.hoisted
const { createMany } = vi.hoisted(() => ({ createMany: vi.fn(async (_args: { data: Record<string, unknown>[] }) => ({})) }));
vi.mock("@/lib/db", () => ({ db: { emailLog: { createMany } } }));

import { sendEmail } from "@/modules/email/send";

const content = { subject: "Hi", heading: "Hello", paragraphs: ["Body"] };
const configure = () => Object.assign(process.env, { EMAIL_PROVIDER: "resend", EMAIL_API_KEY: "KEY", EMAIL_FROM: "AARVEX <o@aarvex.com>" });

describe("sendEmail", () => {
  beforeEach(() => { createMany.mockClear(); for (const k of ["EMAIL_PROVIDER", "EMAIL_API_KEY", "EMAIL_FROM"]) delete process.env[k]; });
  afterEach(() => vi.unstubAllGlobals());

  it("sends nothing and logs SKIPPED when email isn't set up", async () => {
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => new Response("{}"));
    vi.stubGlobal("fetch", fetchMock);
    expect(await sendEmail({ to: "a@b.co", template: "t", content, orderId: "o1" })).toBe("SKIPPED");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(createMany.mock.calls[0][0]).toMatchObject({ data: [{ to: "a@b.co", status: "SKIPPED", orderId: "o1" }] });
  });

  it("sends through the provider and logs SENT", async () => {
    configure();
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await sendEmail({ to: ["a@b.co", "c@d.co"], template: "t", content })).toBe("SENT");
    expect(fetchMock.mock.calls[0][0]).toBe("https://api.resend.com/emails");
    expect(createMany.mock.calls[0][0].data).toHaveLength(2);
  });

  it("logs FAILED, keeps the provider's reason, and never throws or leaks the key", async () => {
    configure();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("domain not verified", { status: 403 })));
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await sendEmail({ to: "a@b.co", template: "t", content })).toBe("FAILED");
    const row = createMany.mock.calls[0][0].data[0];
    expect(row).toMatchObject({ status: "FAILED" });
    expect(row.error).toContain("403");
    expect(row.error).not.toContain("KEY");
    err.mockRestore();
  });

  it("survives the network failing completely", async () => {
    configure();
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("network down"); }));
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await sendEmail({ to: "a@b.co", template: "t", content })).toBe("FAILED");
    err.mockRestore();
  });

  it("does nothing when there is no recipient", async () => {
    expect(await sendEmail({ to: ["", "  "], template: "t", content })).toBe("SKIPPED");
    expect(createMany).not.toHaveBeenCalled();
  });
});
