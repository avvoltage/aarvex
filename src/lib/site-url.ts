/** The public address of the store, without a trailing slash. Used for links inside emails. */
export const siteUrl = (): string => (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
