import { NextResponse } from "next/server";

// Every API route answers with the same shape: { success, message, data, error }.
export interface ApiBody<T> {
  success: boolean;
  message: string;
  data: T | null;
  error: { code: string; details?: unknown } | null;
}

export function ok<T>(data: T, message = "OK", init?: ResponseInit) {
  return NextResponse.json<ApiBody<T>>({ success: true, message, data, error: null }, init);
}

export function fail(code: string, message: string, status = 400, details?: unknown) {
  return NextResponse.json<ApiBody<null>>(
    { success: false, message, data: null, error: { code, ...(details === undefined ? {} : { details }) } },
    { status },
  );
}
