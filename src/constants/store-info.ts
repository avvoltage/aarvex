// Business details used on the About, Contact, Shipping, Returns and FAQ pages.
// REVIEW EVERYTHING HERE before launch: the return rules below are sensible defaults, not your decisions yet.
// Contact details come from environment variables so you can set them without changing code.

export const STORE = {
  name: "AARVEX",
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "",
  supportPhone: process.env.NEXT_PUBLIC_SUPPORT_PHONE ?? "",
  supportHours: process.env.NEXT_PUBLIC_SUPPORT_HOURS ?? "",
  address: process.env.NEXT_PUBLIC_STORE_ADDRESS ?? "",

  /** Days after delivery within which a return can be requested. */
  returnWindowDays: 7,
  /** How long refunds take once a returned item has been received and checked. Shown as written. */
  refundTime: "within 7 working days",
} as const;

export const hasContactDetails = () => !!(STORE.supportEmail || STORE.supportPhone || STORE.address);
