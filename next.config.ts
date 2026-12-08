import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite"],
  async redirects() {
    return [{ source: "/gallery", destination: "/champions", permanent: true }];
  },
  experimental: {
    serverActions: { bodySizeLimit: "4mb" }, // player photos + signatures are sent as data URLs
  },
};

export default nextConfig;
