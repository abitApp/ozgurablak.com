import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dev only: lets the app hydrate when opened via 127.0.0.1 (no effect in production).
  allowedDevOrigins: ["127.0.0.1"],
  images: {
    formats: ["image/avif", "image/webp"],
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
