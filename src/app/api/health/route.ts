import { NextResponse } from "next/server";

// Consistent response shape used by every API route: { success, message, data, error }.
export function GET() {
  return NextResponse.json({ success: true, message: "OK", data: { status: "up" }, error: null });
}
