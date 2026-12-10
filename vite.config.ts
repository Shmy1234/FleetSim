import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  root: "web",
  base: "./",
  plugins: [react()],
  build: { outDir: "../dist", emptyOutDir: true },
  test: {
    root: ".",
    environment: "jsdom",
    setupFiles: ["web/src/test-setup.ts"],
    include: ["web/src/**/*.test.ts", "web/src/**/*.test.tsx", "tools/**/*.test.ts"],
  },
});
