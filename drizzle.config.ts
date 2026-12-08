import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  // Netlify applies migrations from this folder automatically on every deploy.
  out: "netlify/database/migrations",
});
