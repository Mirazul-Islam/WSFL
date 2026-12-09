import { is, sql } from "drizzle-orm";
import { PgTable, getTableConfig } from "drizzle-orm/pg-core";
import { db, hasNetlifyDatabase } from "@/db";
import * as schema from "@/db/schema";

/** Every table.column the code expects, from the Drizzle schema. */
function expectedColumns() {
  const out: { table: string; column: string }[] = [];
  for (const v of Object.values(schema)) if (is(v, PgTable)) {
    const c = getTableConfig(v);
    for (const col of c.columns) out.push({ table: c.name, column: col.name });
  }
  return out;
}

export const dynamic = "force-dynamic";

/**
 * Deployment self-check: GET /api/health
 * Reports which settings are present (never their values) and whether the database is reachable and migrated.
 */
export async function GET() {
  const dbVar = hasNetlifyDatabase()
    ? "Netlify Database"
    : process.env.DATABASE_URL
      ? "DATABASE_URL"
      : process.env.NETLIFY_DATABASE_URL
        ? "NETLIFY_DATABASE_URL"
        : null;
  const secret = process.env.AUTH_SECRET;
  const checks = {
    databaseConfigured: !!dbVar,
    databaseVariable: dbVar,
    databaseReachable: false,
    tablesCreated: false,
    schemaUpToDate: false,
    adminCreated: false,
    authSecretConfigured: !!secret && secret !== "change-me" && secret.length >= 16,
    siteUrlConfigured: !!process.env.NEXT_PUBLIC_SITE_URL,
  };
  const problems: string[] = [];

  if (!dbVar) {
    problems.push("No database: enable Netlify Database for this site or set DATABASE_URL, then redeploy.");
  } else {
    try {
      const rows = async <T,>(q: ReturnType<typeof sql>) => ((await db.execute(q)) as unknown as { rows: T[] }).rows;
      await db.execute(sql`select 1`);
      checks.databaseReachable = true;
      const t = await rows<{ t: string | null }>(sql`select to_regclass('public.users')::text as t`);
      checks.tablesCreated = !!t[0]?.t;
      if (checks.tablesCreated) {
        const have = await rows<{ t: string; c: string }>(sql`select table_name as t, column_name as c from information_schema.columns where table_schema = 'public'`);
        const set = new Set(have.map((h) => `${h.t}.${h.c}`));
        const missing = expectedColumns().filter((e) => !set.has(`${e.table}.${e.column}`)).map((e) => `${e.table}.${e.column}`);
        checks.schemaUpToDate = missing.length === 0;
        if (missing.length)
          problems.push(`The database is missing ${missing.length} column(s) the site needs: ${missing.slice(0, 20).join(", ")}. The latest migrations haven't been applied: redeploy, and check the deploy log for a migration error.`);
        const r = await rows<{ n: number }>(sql`select count(*)::int as n from users where role = 'admin'`);
        checks.adminCreated = (r[0]?.n ?? 0) > 0;
      } else {
        problems.push("Database has no tables: migrations haven't been applied. Redeploy (Netlify Database applies netlify/database/migrations on deploy).");
      }
    } catch (e) {
      problems.push(`Database connection failed: ${(e as Error).message.slice(0, 200)}`);
    }
  }
  if (!checks.authSecretConfigured) problems.push("AUTH_SECRET is missing or too short: set a long random value in Environment variables, then redeploy.");
  if (!checks.siteUrlConfigured) problems.push("NEXT_PUBLIC_SITE_URL is not set: waiver links will use the Netlify URL (optional).");
  if (checks.tablesCreated && !checks.adminCreated) problems.push("No admin yet: visit /setup to create the first admin account.");

  const ok = checks.databaseReachable && checks.tablesCreated && checks.schemaUpToDate && checks.authSecretConfigured;
  return Response.json({ ok, checks, problems }, { status: ok ? 200 : 503, headers: { "cache-control": "no-store" } });
}
