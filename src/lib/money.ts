// Money is calculated in "minor units" (paisa, 1 taka = 100) as whole numbers, so totals never drift.
// The database stores Decimal(12,2); convert at the edges only.

export const toMinor = (v: { toString(): string } | number): number => Math.round(Number(v) * 100);
export const fromMinor = (minor: number): string => (minor / 100).toFixed(2);
/** Whole-taka display value, e.g. 499000 -> 4990. */
export const takaOf = (minor: number): number => Math.round(minor / 100);
