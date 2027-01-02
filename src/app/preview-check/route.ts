// TEMPORARY, preview only: removed before merging. Checks that saving a change clears the public pages' cached data.
import { asc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { matches } from "@/db/schema";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const host = req.headers.get("host") ?? "";
  if (process.env.PREVIEW_CHECK !== "1" || !host.startsWith("deploy-preview-5--")) return new Response("Not found", { status: 404 });
  const n = Number(new URL(req.url).searchParams.get("score"));
  const m = await db.query.matches.findFirst({ where: eq(matches.status, "finished"), orderBy: asc(matches.id) });
  if (!m || !Number.isInteger(n) || n < 0 || n > 99) return Response.json({ id: m?.id, score: m?.homeScore });
  await db.update(matches).set({ homeScore: n }).where(eq(matches.id, m.id));
  revalidatePath("/", "layout");
  return Response.json({ id: m.id, was: m.homeScore, now: n });
}
