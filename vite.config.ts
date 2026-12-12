import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { defaultEngine, simApiPlugin } from "./tools/simApi.mjs";

export default defineConfig({
  root: "web",
  base: "./",
  plugins: [react(), simApiPlugin(defaultEngine())],
  build: { outDir: "../dist", emptyOutDir: true },
  test: {
    root: ".",
    environment: "jsdom",
    setupFiles: ["web/src/test-setup.ts"],
    include: ["web/src/**/*.test.ts", "web/src/**/*.test.tsx", "tools/**/*.test.ts"],
  },
});
