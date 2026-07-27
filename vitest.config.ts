import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    // The engine is pure & isomorphic — Node environment is enough (no DOM).
    environment: "node",
    include: ["src/reasoning/**/*.test.ts"],
    globals: true,
  },
});
