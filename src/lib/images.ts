import "server-only";

/**
 * Images are stored as small data URLs (resized in the browser by ImageInput before upload).
 * Returns null for "no image", throws with a friendly message for anything else that isn't OK.
 * SVG is only accepted from admins: captains' uploads are always PNG/JPEG/WebP.
 */
export function validImage(v: string | null | undefined, maxKb = 400, allowSvg = true): string | null {
  if (!v) return null;
  const types = allowSvg ? "png|jpeg|webp|svg\\+xml" : "png|jpeg|webp";
  if (!new RegExp(`^data:image/(${types});base64,[A-Za-z0-9+/=]+$`).test(v)) throw new Error("Please upload a JPG or PNG image.");
  if (v.length > maxKb * 1024 * 1.37) throw new Error("That image is too large. Try a smaller one.");
  return v;
}
