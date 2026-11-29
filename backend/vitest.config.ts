import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

const src = (path: string) =>
  fileURLToPath(new URL(`./src/${path}`, import.meta.url));

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    fileParallelism: false,
    testTimeout: 30000,
    hookTimeout: 30000,
  },
  resolve: {
    alias: {
      "@core": src("core"),
      "@modules": src("modules"),
      "@shared": src("shared"),
      "@utils": src("utils"),
    },
  },
});
