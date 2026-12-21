import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  // Past cards (2023, 2024) are static HTML sites archived in public/<year>/.
  // Next serves public/ files only by exact path, so map the clean URLs to them.
  async rewrites() {
    return ["2023", "2024"].flatMap((year) => [
      { source: `/${year}`, destination: `/${year}/index.html` },
      { source: `/${year}/cindy`, destination: `/${year}/cindy/index.html` },
    ]);
  },
  // /cindy2025 moved to /2025/cindy; keep the old (already shared) URL working.
  // The home page is this year's card (temporary, so next year can move it).
  async redirects() {
    return [
      { source: "/cindy2025", destination: "/2025/cindy", permanent: true },
      { source: "/", destination: "/2026", permanent: false },
    ];
  },
  webpack: (config, { isServer }) => {
    // Handle face-api.js and TensorFlow.js for client-side only
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        crypto: false,
      };
    }
    return config;
  },
  turbopack: {},
};

export default nextConfig;
