import type { NextConfig } from "next";

const config: NextConfig = {
  output: "standalone",
  // Workspace packages ship TypeScript source.
  transpilePackages: ["@triageflow/ui", "@triageflow/contracts"],
  turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"] } } },
};

export default config;
