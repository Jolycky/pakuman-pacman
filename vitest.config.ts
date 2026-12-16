import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    coverage: {
      include: ["src/**/*.ts"],
      // Browser-only glue (DOM, canvas, WebRTC). Not unit-tested: `scripts/smoke.mjs` drives
      // main.ts and render.ts in headless Chrome in CI; net.ts needs two browsers (docs/learn/08).
      exclude: ["src/**/*.test.ts", "src/main.ts", "src/net.ts", "src/render.ts"],
      reporter: ["text-summary", "html"],
    },
  },
});
