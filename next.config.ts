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
    "/**": [
      "./.cache/**/*",
      ...(process.env.VERCEL
        ? [
            "./node_modules/onnxruntime-node/bin/napi-v3/win32/**/*",
            "./node_modules/onnxruntime-node/bin/napi-v3/darwin/**/*",
            "./node_modules/onnxruntime-node/bin/napi-v3/linux/arm64/**/*",
          ]
        : []),
    ],
  },
};

export default nextConfig;
