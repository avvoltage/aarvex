import "server-only";
import { createHash } from "node:crypto";

export const UPLOAD_FOLDER = "aarvex/products";
export const ALLOWED_FORMATS = "jpg,png,webp,avif";

function config() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  return cloudName && apiKey && apiSecret ? { cloudName, apiKey, apiSecret } : null;
}

/** Cloudinary signature: SHA-1 of the sorted "key=value" pairs joined with "&", followed by the API secret. */
export function signParams(params: Record<string, string | number>, secret: string): string {
  const base = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&");
  return createHash("sha1").update(base + secret).digest("hex");
}

/** Everything the browser needs to upload one image straight to Cloudinary. The secret never leaves the server. */
export function createUploadSignature() {
  const c = config();
  if (!c) return null;
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { allowed_formats: ALLOWED_FORMATS, folder: UPLOAD_FOLDER, timestamp };
  return { cloudName: c.cloudName, apiKey: c.apiKey, timestamp, folder: UPLOAD_FOLDER, allowedFormats: ALLOWED_FORMATS, signature: signParams(params, c.apiSecret) };
}

/** Only accept images that live in our own Cloudinary account and folder. */
export function isOwnImage(url: string, publicId: string): boolean {
  const c = config();
  if (!c) return false;
  return url.startsWith(`https://res.cloudinary.com/${c.cloudName}/`) && publicId.startsWith(`${UPLOAD_FOLDER}/`) && !publicId.includes("..");
}

/** Deletes an image from Cloudinary. Best effort: a failure leaves an unused file but never breaks a save. */
export async function destroyImage(publicId: string): Promise<void> {
  const c = config();
  if (!c || !publicId.startsWith(`${UPLOAD_FOLDER}/`)) return;
  const timestamp = Math.floor(Date.now() / 1000);
  const body = new URLSearchParams({ public_id: publicId, timestamp: String(timestamp), api_key: c.apiKey, signature: signParams({ public_id: publicId, timestamp }, c.apiSecret) });
  try {
    await fetch(`https://api.cloudinary.com/v1_1/${c.cloudName}/image/destroy`, { method: "POST", body });
  } catch (e) {
    console.error("Cloudinary destroy failed", publicId, e);
  }
}
