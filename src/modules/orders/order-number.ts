import { randomInt } from "node:crypto";

/** e.g. "AX-48201736". Unique in the database; the service retries on the rare collision. */
export function generateOrderNumber(): string {
  return `AX-${randomInt(10_000_000, 100_000_000)}`;
}
