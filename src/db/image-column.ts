import { createHash } from "node:crypto";
import { sql, type AnyColumn } from "drizzle-orm";
import { customType } from "drizzle-orm/pg-core";

/**
 * Uploaded images (team logos, player/referee photos, sponsor logos) are stored in the database as data URLs.
 * Putting those straight into pages made every page several megabytes, so the site painted slowly and in pieces.
 *
 * This column type hands the app a short, cacheable URL instead — `/img/<key>.<ext>`, served by src/app/img/[key] —
 * and turns such a URL back into the stored image when it is written again (e.g. a form saved without a new upload).
 * The key is an md5 of the image's first and last 2,048 characters plus its length, which Postgres can compute too.
 */
export const IMG_URL_RE = /^\/img\/([0-9a-f]{32})-(\d+)\.(png|jpg|webp|svg)$/;
const EXT: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/svg+xml": "svg" };

export function imageKey(dataUrl: string) {
  return createHash("md5").update(dataUrl.slice(0, 2048) + dataUrl.slice(-2048)).digest("hex");
}

export function imageUrl(v: string | null): string | null {
  if (!v || !v.startsWith("data:")) return v;
  const mime = v.slice(5, v.indexOf(";"));
  const ext = EXT[mime];
  if (!ext) return v;
  return `/img/${imageKey(v)}-${v.length}.${ext}`;
}

/**
 * imageUrl() worked out inside Postgres. A plain select of an image column downloads the whole image from the
 * database just to build its short URL; selecting this instead downloads only the URL. Use it for reads that list rows.
 */
export function imageUrlSql(c: AnyColumn) {
  const url = (ext: string) => sql`'/img/' || md5(left(${c}, 2048) || right(${c}, 2048)) || '-' || length(${c}) || ${sql.raw(`'.${ext}'`)}`;
  return sql<string | null>`CASE split_part(left(${c}, 64), ';', 1)
    WHEN 'data:image/png' THEN ${url("png")} WHEN 'data:image/jpeg' THEN ${url("jpg")}
    WHEN 'data:image/webp' THEN ${url("webp")} WHEN 'data:image/svg+xml' THEN ${url("svg")} ELSE ${c} END`;
}

/** SQL that finds the stored image for a key (any image column). */
export function imageLookup(key: string, length: number) {
  return sql`(SELECT c FROM (
      SELECT logo AS c FROM teams UNION ALL SELECT photo FROM players UNION ALL SELECT photo FROM users UNION ALL SELECT logo FROM sponsors
    ) img WHERE c IS NOT NULL AND length(c) = ${length} AND md5(left(c, 2048) || right(c, 2048)) = ${key} LIMIT 1)`;
}

export const image = customType<{ data: string; driverData: string }>({
  dataType: () => "text",
  fromDriver: (v) => imageUrl(v) as string,
  toDriver: (v) => {
    const m = typeof v === "string" ? IMG_URL_RE.exec(v) : null;
    return m ? imageLookup(m[1], Number(m[2])) : v;
  },
});
