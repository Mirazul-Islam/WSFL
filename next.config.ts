import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: { bodySizeLimit: "4mb" }, // player photos + signatures are sent as data URLs
  },
};

export default nextConfig;
