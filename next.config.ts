import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  // /cindy2025 moved to /2025/cindy; keep the old (already shared) URL working.
  async redirects() {
    return [{ source: "/cindy2025", destination: "/2025/cindy", permanent: true }];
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
