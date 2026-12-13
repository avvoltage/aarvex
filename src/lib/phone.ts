/** "+8801712-345678" -> "01712345678". Returns null when it isn't a Bangladesh mobile number. */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/[\s-]/g, "").replace(/^\+?88/, "");
  return /^01[3-9]\d{8}$/.test(digits) ? digits : null;
}
