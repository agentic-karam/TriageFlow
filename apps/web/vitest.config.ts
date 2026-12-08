import { defineConfig } from "vitest/config";

// Next needs `jsx: preserve` in tsconfig; tests compile JSX themselves.
export default defineConfig({ oxc: { jsx: { runtime: "automatic" } } });
