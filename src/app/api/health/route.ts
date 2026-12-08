import { sql } from "drizzle-orm";
import { db } from "@/db";

export const dynamic = "force-dynamic";

/**
 * Deployment self-check: GET /api/health
 * Reports which settings are present (never their values) and whether the database is reachable and migrated.
 */
export async function GET() {
  const secret = process.env.AUTH_SECRET;
  const checks = {
    databaseReachable: false,
    tablesCreated: false,
    adminCreated: false,
    authSecretConfigured: !!secret && secret !== "change-me" && secret.length >= 16,
    siteUrlConfigured: !!process.env.NEXT_PUBLIC_SITE_URL,
  };
  const problems: string[] = [];

  try {
    const rows = async <T,>(q: ReturnType<typeof sql>) => {
      const r = (await db.execute(q)) as unknown as { rows?: T[] } | T[];
      return (Array.isArray(r) ? r : (r.rows ?? [])) as T[];
    };
    await rows(sql`select 1`);
    checks.databaseReachable = true;
    const t = await rows<{ t: string | null }>(sql`select to_regclass('public.users') as t`);
    checks.tablesCreated = !!t[0]?.t;
    if (checks.tablesCreated) {
      const r = await rows<{ n: number }>(sql`select count(*)::int as n from users where role = 'admin'`);
      checks.adminCreated = (r[0]?.n ?? 0) > 0;
    } else {
      problems.push("Database has no tables: migrations didn't run. Redeploy — Netlify applies migrations in netlify/database/migrations automatically.");
    }
  } catch (e) {
    problems.push(`Database connection failed: ${(e as Error).message.slice(0, 200)}`);
  }
  if (!checks.authSecretConfigured) problems.push("AUTH_SECRET is missing or too short: set a long random value in Environment variables, then redeploy.");
  if (!checks.siteUrlConfigured) problems.push("NEXT_PUBLIC_SITE_URL is not set: waiver links will use the Netlify URL (optional).");
  if (checks.tablesCreated && !checks.adminCreated) problems.push("No admin yet: visit /setup to create the first admin account.");

  const ok = checks.databaseReachable && checks.tablesCreated && checks.authSecretConfigured;
  return Response.json({ ok, checks, problems }, { status: ok ? 200 : 503, headers: { "cache-control": "no-store" } });
}
