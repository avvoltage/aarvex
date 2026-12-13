/** "1–2 days", "3 days", "1 day". */
export const daysEta = (min: number, max: number): string => (min === max ? `${min} day${min === 1 ? "" : "s"}` : `${min}–${max} days`);
