import { formatPrice } from "@/lib/format";

export interface ZoneInfo { fee: number; minDays: number; maxDays: number; freeOver: number | null }
export interface DeliveryInfo { inside: ZoneInfo; outside: ZoneInfo }

// Used only if the delivery rules haven't been created in the database yet.
export const DEFAULT_DELIVERY: DeliveryInfo = {
  inside: { fee: 60, minDays: 1, maxDays: 2, freeOver: 3000 },
  outside: { fee: 120, minDays: 3, maxDays: 5, freeOver: null },
};

export const daysText = (z: ZoneInfo) => (z.minDays === z.maxDays ? `${z.minDays} day${z.minDays === 1 ? "" : "s"}` : `${z.minDays}–${z.maxDays} days`);

/** "৳60, or free on orders of ৳3,000 or more" */
export const feeText = (z: ZoneInfo) => (z.freeOver ? `${formatPrice(z.fee)}, or free on orders of ${formatPrice(z.freeOver)} or more` : formatPrice(z.fee));
