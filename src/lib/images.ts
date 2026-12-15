import "server-only";
import { IMG_URL_RE } from "@/db/image-column";

/**
 * Images are stored as small data URLs (resized in the browser by ImageInput before upload).
 * Returns null for "no image", throws with a friendly message for anything else that isn't OK.
 * SVG is only accepted from admins: captains' uploads are always PNG/JPEG/WebP.
 */
export function validImage(v: string | null | undefined, maxKb = 400, allowSvg = true): string | null {
  if (!v) return null;
  // An image that is already saved comes back from the form as its /img/… URL: keep it (see db/image-column.ts).
  if (IMG_URL_RE.test(v)) return v;
  const types = allowSvg ? "png|jpeg|webp|svg\\+xml" : "png|jpeg|webp";
  if (!new RegExp(`^data:image/(${types});base64,[A-Za-z0-9+/=]+$`).test(v)) throw new Error("Please upload a JPG or PNG image.");
  if (v.length > maxKb * 1024 * 1.37) throw new Error("That image is too large. Try a smaller one.");
  return v;
}
