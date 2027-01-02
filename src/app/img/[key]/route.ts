import { sql } from "drizzle-orm";
import { db } from "@/db";
import { IMG_URL_RE, imageLookup } from "@/db/image-column";

/** Serves an uploaded image by its content key (see db/image-column.ts). The URL changes when the image does, so it can be cached for good. */
export async function GET(_req: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const m = IMG_URL_RE.exec(`/img/${key}`);
  if (!m) return new Response("Not found", { status: 404 });
  let dataUrl: string | null = null;
  try {
    const res = (await db.execute(sql`SELECT ${imageLookup(m[1], Number(m[2]))} AS c`)) as unknown as { rows: { c: string | null }[] };
    dataUrl = res.rows[0]?.c ?? null;
  } catch {
    return new Response("Unavailable", { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  const comma = dataUrl?.indexOf(",") ?? -1;
  if (!dataUrl || !dataUrl.startsWith("data:") || comma < 0) {
    return new Response("Not found", { status: 404, headers: { "Cache-Control": "public, max-age=60" } });
  }
  const meta = dataUrl.slice(5, comma);
  const type = meta.split(";")[0] || "application/octet-stream";
  const body = meta.endsWith(";base64") ? Buffer.from(dataUrl.slice(comma + 1), "base64") : Buffer.from(decodeURIComponent(dataUrl.slice(comma + 1)));
  return new Response(body, {
    headers: {
      "Content-Type": type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "Netlify-CDN-Cache-Control": "public, durable, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      ...(type === "image/svg+xml" ? { "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox" } : {}),
    },
  });
}
