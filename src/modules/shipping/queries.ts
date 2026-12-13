import "server-only";
import { db } from "@/lib/db";
import { DEFAULT_DELIVERY, type DeliveryInfo, type ZoneInfo } from "./format";

const toZone = (r: { fee: { toString(): string }; freeOver: { toString(): string } | null; minDays: number; maxDays: number }): ZoneInfo => ({
  fee: Number(r.fee), freeOver: r.freeOver ? Number(r.freeOver) : null, minDays: r.minDays, maxDays: r.maxDays,
});

/** Delivery fees and times as configured for checkout, so the info pages always match what customers are charged. */
export async function getDeliveryInfo(): Promise<DeliveryInfo> {
  try {
    const rows = await db.deliveryRule.findMany();
    const inside = rows.find((r) => r.zone === "INSIDE_DHAKA");
    const outside = rows.find((r) => r.zone === "OUTSIDE_DHAKA");
    return { inside: inside ? toZone(inside) : DEFAULT_DELIVERY.inside, outside: outside ? toZone(outside) : DEFAULT_DELIVERY.outside };
  } catch {
    return DEFAULT_DELIVERY;
  }
}
