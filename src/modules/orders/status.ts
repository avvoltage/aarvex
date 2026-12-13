// Order status rules. Cancelled and Returned are final, and both put the stock back.

export const ORDER_STATUSES = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "RETURNED"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

const NEXT: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED", "RETURNED"],
  DELIVERED: ["RETURNED"],
  CANCELLED: [],
  RETURNED: [],
};

export const allowedNext = (s: OrderStatus) => NEXT[s];
export const canTransition = (from: OrderStatus, to: OrderStatus) => NEXT[from].includes(to);
export const restocks = (to: OrderStatus) => to === "CANCELLED" || to === "RETURNED";
export const statusLabel = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();
