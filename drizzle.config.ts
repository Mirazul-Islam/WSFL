import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  // Netlify Database applies every migration in this folder automatically on deploy.
  out: "./netlify/database/migrations",
  migrations: { prefix: "timestamp" },
});
