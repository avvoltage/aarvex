import { adminRoute } from "@/modules/auth/guard";
import { createUploadSignature } from "@/lib/cloudinary";
import { fail, ok } from "@/lib/api";
import { rateLimited } from "@/lib/rate-limit";

// Only staff who can edit products get an upload signature.
export const POST = adminRoute("products:write", async (ctx) => {
  const limited = await rateLimited("upload", ctx.adminId);
  if (limited) return fail("RATE_LIMITED", limited, 429);
  const sig = createUploadSignature();
  return sig ? ok(sig) : fail("NOT_CONFIGURED", "Image uploads aren’t set up yet. Add the Cloudinary keys to .env.", 503);
});
