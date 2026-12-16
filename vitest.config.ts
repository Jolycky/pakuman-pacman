import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    coverage: {
      include: ["src/**/*.ts"],
      // Browser-only glue: covered by the headless browser checks, not unit tests.
      exclude: ["src/**/*.test.ts", "src/main.ts", "src/net.ts", "src/render.ts"],
      reporter: ["text-summary", "html"],
    },
  },
});
