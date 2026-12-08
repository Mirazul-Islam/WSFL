import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
