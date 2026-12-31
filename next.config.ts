import type { NextConfig } from "next";

const apiUrl = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000"
).replace(/\/+$/, "");
const cloudflareBuild = process.env.NEXT_PUBLIC_CLOUDFLARE_BUILD === "1";

const nextConfig: NextConfig = {
  cacheComponents: !cloudflareBuild,
  partialPrefetching: !cloudflareBuild,
  async rewrites() {
    const proxyApi = process.env.NODE_ENV === "development" || cloudflareBuild;
    if (!proxyApi || !/^https?:\/\//i.test(apiUrl)) {
      return [];
    }

    return [{ source: "/_backend/:path*", destination: `${apiUrl}/:path*` }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
