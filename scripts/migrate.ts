/**
 * Applies SQL migrations in ./netlify/database/migrations for LOCAL development (PGlite), or to an external
 * Postgres given by DATABASE_URL.
 * On Netlify, Netlify Database applies these migrations automatically on every deploy — don't run this there.
 */
import path from "node:path";

const url = process.env.DATABASE_URL;
const migrationsFolder = path.resolve(__dirname, "..", "netlify", "database", "migrations");

async function main() {
  if (!url && process.env.NETLIFY) {
    console.log("Skipping: Netlify Database applies netlify/database/migrations automatically on deploy.");
    return;
  }
  if (url) {
    const { neon } = await import("@neondatabase/serverless");
    const { drizzle } = await import("drizzle-orm/neon-http");
    const { migrate } = await import("drizzle-orm/neon-http/migrator");
    await migrate(drizzle(neon(url)), { migrationsFolder });
    console.log("✓ Migrations applied to Postgres");
  } else {
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    const dir = process.env.PGLITE_DIR || "./.data/pglite";
    (await import("node:fs")).mkdirSync(dir, { recursive: true });
    const client = new PGlite(dir);
    await migrate(drizzle(client), { migrationsFolder });
    await client.close();
    console.log("✓ Migrations applied to local PGlite database (.data/pglite)");
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
