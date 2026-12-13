import { z } from "zod";

export const reviewSchema = z.object({
  orderItemId: z.string().min(1).max(40),
  rating: z.coerce.number({ message: "Choose a star rating." }).int().min(1, "Choose a star rating.").max(5, "Choose a star rating."),
  title: z.string().trim().min(3, "Add a short title.").max(80, "Keep the title under 80 characters."),
  body: z.string().trim().min(10, "Write at least 10 characters.").max(1000, "Keep the review under 1,000 characters."),
});

export type ReviewFormState = { ok?: boolean; message?: string; errors?: Record<string, string> } | undefined;

/** Average (two decimals) and count for a list of star ratings. */
export function summarizeRatings(ratings: number[]) {
  if (!ratings.length) return { average: 0, count: 0 };
  return { average: Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 100) / 100, count: ratings.length };
}
