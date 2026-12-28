import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    // the service worker must never be served stale, or installed apps keep old logic
    return [{ source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }] }];
  },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"] },
    },
  },
};

export default nextConfig;
