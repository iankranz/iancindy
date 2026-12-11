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
