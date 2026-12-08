/** Applies SQL migrations in ./drizzle to the configured database (Neon in prod, PGlite locally). */
import path from "node:path";

const url = process.env.NETLIFY_DATABASE_URL || process.env.DATABASE_URL;
const migrationsFolder = path.resolve(__dirname, "..", "drizzle");

async function main() {
  if (!url && (process.env.NETLIFY || process.env.CI)) {
    // Fail the deploy loudly instead of shipping a site with no database.
    throw new Error(
      "No database configured for this build.\n" +
        "→ Netlify: open your site → Extensions → Netlify DB (or run `npx netlify db init`), or set DATABASE_URL\n" +
        "  in Site configuration → Environment variables. Then trigger a new deploy.",
    );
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
