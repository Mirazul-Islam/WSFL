import "server-only";
import { drizzle } from "drizzle-orm/netlify-db";
import * as schema from "./schema";

/**
 * Netlify Database (managed Postgres). The connection is configured automatically by Netlify,
 * both in deploys and under `netlify dev` — no connection string is needed.
 * Migrations in netlify/database/migrations are applied by Netlify at deploy time.
 */
function create() {
  return drizzle({ schema });
}

export type DB = ReturnType<typeof create>;

const g = globalThis as unknown as { __sflDb?: DB };

export const db: DB = g.__sflDb ?? (g.__sflDb = create());
export { schema };
