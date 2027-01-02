import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Part of every cache key in src/lib/public-data.ts: a deploy (which can change data through a migration) starts fresh.
  env: { DATA_CACHE_VERSION: process.env.DEPLOY_ID ?? "local", PREVIEW_CHECK: process.env.CONTEXT === "deploy-preview" ? "1" : "" },
  serverExternalPackages: ["@electric-sql/pglite"],
  // Fonts and crest read from disk by the Instagram graphics (src/lib/share-image.tsx).
  outputFileTracingIncludes: {
    "/api/share/**": ["./src/assets/fonts/**", "./public/brand/wise-sfl-crest-1024.png"],
  },
  async redirects() {
    return [{ source: "/gallery", destination: "/champions", permanent: true }];
  },
  experimental: {
    serverActions: { bodySizeLimit: "4mb" }, // player photos + signatures are sent as data URLs
  },
};

export default nextConfig;
