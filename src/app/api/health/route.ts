import { neon } from "@neondatabase/serverless";

export const dynamic = "force-dynamic";

/**
 * Deployment self-check: GET /api/health
 * Reports which settings are present (never their values) and whether the database is reachable and migrated.
 */
export async function GET() {
  const dbVar = process.env.NETLIFY_DATABASE_URL ? "NETLIFY_DATABASE_URL" : process.env.DATABASE_URL ? "DATABASE_URL" : null;
  const url = process.env.NETLIFY_DATABASE_URL || process.env.DATABASE_URL;
  const secret = process.env.AUTH_SECRET;
  const checks = {
    databaseConfigured: !!dbVar,
    databaseVariable: dbVar,
    databaseReachable: false,
    tablesCreated: false,
    adminCreated: false,
    authSecretConfigured: !!secret && secret !== "change-me" && secret.length >= 16,
    siteUrlConfigured: !!process.env.NEXT_PUBLIC_SITE_URL,
  };
  const problems: string[] = [];

  if (!url) {
    problems.push("No database: enable Netlify DB (Extensions → Netlify DB) or set DATABASE_URL, then redeploy.");
  } else {
    try {
      const sql = neon(url);
      await sql`select 1`;
      checks.databaseReachable = true;
      const t = (await sql`select to_regclass('public.users') as t`) as { t: string | null }[];
      checks.tablesCreated = !!t[0]?.t;
      if (checks.tablesCreated) {
        const r = (await sql`select count(*)::int as n from users where role = 'admin'`) as { n: number }[];
        checks.adminCreated = (r[0]?.n ?? 0) > 0;
      } else {
        problems.push("Database has no tables: migrations didn't run. Redeploy (the build runs `npm run db:migrate`).");
      }
    } catch (e) {
      problems.push(`Database connection failed: ${(e as Error).message.slice(0, 200)}`);
    }
  }
  if (!checks.authSecretConfigured) problems.push("AUTH_SECRET is missing or too short: set a long random value in Environment variables, then redeploy.");
  if (!checks.siteUrlConfigured) problems.push("NEXT_PUBLIC_SITE_URL is not set: waiver links will use the Netlify URL (optional).");
  if (checks.tablesCreated && !checks.adminCreated) problems.push("No admin yet: visit /setup to create the first admin account.");

  const ok = checks.databaseReachable && checks.tablesCreated && checks.authSecretConfigured;
  return Response.json({ ok, checks, problems }, { status: ok ? 200 : 503, headers: { "cache-control": "no-store" } });
}
