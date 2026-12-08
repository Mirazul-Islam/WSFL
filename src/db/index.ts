import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

/**
 * Production (Netlify): Netlify Database (managed Postgres). The connection is provided by the platform
 * through `@netlify/database`; migrations in netlify/database/migrations are applied automatically on deploy.
 * Other hosts: any Postgres via DATABASE_URL (or the legacy NETLIFY_DATABASE_URL from the Neon extension).
 * Local development: when no connection is configured, an embedded Postgres (PGlite) stored in ./.data is used.
 *
 * Note: the serverless HTTP driver has no interactive transactions, so the app avoids db.transaction().
 */
export type DB = NeonHttpDatabase<typeof schema>;

/** True on Netlify / AWS Lambda / other serverless hosts, where the local disk is read-only. */
export const isServerless = !!(process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT || process.env.VERCEL);

const g = globalThis as unknown as { __sflDb?: DB; Netlify?: { env?: { get(k: string): string | undefined } } };

/** True when Netlify Database is connected (reads the same sources as `@netlify/database`). */
export function hasNetlifyDatabase(): boolean {
  return !!(g.Netlify?.env?.get("NETLIFY_DB_URL") || process.env.NETLIFY_DB_URL);
}

/* eslint-disable @typescript-eslint/no-require-imports */
function create(): DB {
  if (hasNetlifyDatabase()) {
    const { getDatabase } = require("@netlify/database") as typeof import("@netlify/database");
    const conn = getDatabase();
    if (conn.driver === "serverless") return drizzleNeon(conn.httpClient, { schema });
    const { drizzle } = require("drizzle-orm/node-postgres") as typeof import("drizzle-orm/node-postgres");
    return drizzle(conn.pool, { schema }) as unknown as DB;
  }
  const url = process.env.DATABASE_URL || process.env.NETLIFY_DATABASE_URL;
  if (url) return drizzleNeon(neon(url), { schema });
  if (isServerless) {
    throw new Error(
      "No database configured. Enable Netlify Database for this site or set DATABASE_URL, then redeploy. Visit /api/health to check.",
    );
  }
  const { PGlite } = require("@electric-sql/pglite") as typeof import("@electric-sql/pglite");
  const { drizzle } = require("drizzle-orm/pglite") as typeof import("drizzle-orm/pglite");
  const dir = process.env.PGLITE_DIR || "./.data/pglite";
  (require("node:fs") as typeof import("node:fs")).mkdirSync(dir, { recursive: true });
  const client = new PGlite(dir);
  return drizzle(client, { schema }) as unknown as DB;
}
/* eslint-enable @typescript-eslint/no-require-imports */

function get(): DB {
  return g.__sflDb ?? (g.__sflDb = create());
}

/** Connects on first use, so importing this module never fails (e.g. during `next build`). */
export const db: DB = new Proxy({} as DB, {
  get(_t, prop) {
    const real = get() as unknown as Record<PropertyKey, unknown>;
    const v = real[prop];
    return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(real) : v;
  },
});
export { schema };
