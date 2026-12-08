import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

/**
 * Production (Netlify): Netlify DB / Neon Postgres over HTTP — ideal for serverless functions.
 * Local development: when no connection string is set, an embedded Postgres (PGlite) stored in ./.data is used.
 *
 * Note: the HTTP driver has no interactive transactions, so the app avoids db.transaction().
 */
export type DB = NeonHttpDatabase<typeof schema>;

const url = process.env.NETLIFY_DATABASE_URL || process.env.DATABASE_URL;

/** True on Netlify / AWS Lambda / other serverless hosts, where the local disk is read-only. */
export const isServerless = !!(process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT || process.env.VERCEL);

const g = globalThis as unknown as { __sflDb?: DB };

function create(): DB {
  if (url) return drizzleNeon(neon(url), { schema });
  if (isServerless) {
    throw new Error(
      "No database configured. Enable Netlify DB for this site (sets NETLIFY_DATABASE_URL) or set DATABASE_URL, then redeploy. Visit /api/health to check.",
    );
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PGlite } = require("@electric-sql/pglite") as typeof import("@electric-sql/pglite");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { drizzle } = require("drizzle-orm/pglite") as typeof import("drizzle-orm/pglite");
  const dir = process.env.PGLITE_DIR || "./.data/pglite";
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  (require("node:fs") as typeof import("node:fs")).mkdirSync(dir, { recursive: true });
  const client = new PGlite(dir);
  return drizzle(client, { schema }) as unknown as DB;
}

export const db: DB = g.__sflDb ?? (g.__sflDb = create());
export { schema };
