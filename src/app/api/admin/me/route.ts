import { adminRoute } from "@/modules/auth/guard";
import { ok } from "@/lib/api";

// Any active staff member can see their own roles and permissions.
export const GET = adminRoute(null, (ctx) =>
  ok({ email: ctx.email, name: ctx.name, roles: ctx.roles, permissions: ctx.permissions }),
);
