import { describe, expect, it } from "vitest";
import { fail, ok } from "@/lib/api";

describe("API response helpers", () => {
  it("wraps success responses in the standard shape", async () => {
    const res = ok({ id: 1 }, "Created", { status: 201 });
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ success: true, message: "Created", data: { id: 1 }, error: null });
  });

  it("wraps failures with a code and status", async () => {
    const res = fail("FORBIDDEN", "No access", 403);
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ success: false, message: "No access", data: null, error: { code: "FORBIDDEN" } });
  });

  it("includes details only when given", async () => {
    const body = await fail("INVALID", "Bad input", 422, { field: "email" }).json();
    expect(body.error).toEqual({ code: "INVALID", details: { field: "email" } });
  });
});
