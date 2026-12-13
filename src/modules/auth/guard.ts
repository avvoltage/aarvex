import { fail } from "@/lib/api";
import { isSameOrigin } from "@/lib/origin";
import { getAdminContext, type AdminContext } from "./admin";
import { hasPermission, type PermissionKey } from "./permissions";

type Handler = (ctx: AdminContext, req: Request) => Promise<Response> | Response;

/** Wraps an admin API route so the permission is checked on the server before the handler runs. */
export function adminRoute(permission: PermissionKey | null, handler: Handler) {
  return async (req: Request) => {
    // Cookie-based sign-in means a request from another website would carry the cookie too. Refuse those.
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !isSameOrigin(req.headers.get("origin"), req.headers.get("x-forwarded-host") ?? req.headers.get("host"))) {
      return fail("BAD_ORIGIN", "This request came from another site.", 403);
    }
    const ctx = await getAdminContext();
    if (!ctx) return fail("UNAUTHENTICATED", "Sign in with a staff account.", 401);
    if (permission && !hasPermission(ctx.permissions, permission)) {
      return fail("FORBIDDEN", "You don’t have permission to do this.", 403);
    }
    return handler(ctx, req);
  };
}
