import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@huggingface/transformers", "onnxruntime-node"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  outputFileTracingIncludes: {
    "/**": ["./data/**/*"],
  },
  outputFileTracingExcludes: {
    "/**": ["./.cache/**/*"],
  },
};

export default nextConfig;
