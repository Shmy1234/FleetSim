import { defaultExclude, defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { defaultEngine, simApiPlugin } from "./tools/simApi.mjs";

const keyboard = "web/src/keyboard.test.ts";
const cli = "tools/cli.test.ts";

export default defineConfig({
  root: "web",
  base: "./",
  plugins: [react(), simApiPlugin(defaultEngine())],
  build: { outDir: "../dist", emptyOutDir: true },
  test: {
    root: ".",
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          environment: "node",
          include: ["web/src/**/*.test.ts", "tools/**/*.test.ts"],
          exclude: [...defaultExclude, keyboard, cli],
        },
      },
      {
        extends: true,
        test: {
          name: "dom",
          environment: "jsdom",
          setupFiles: ["web/src/test-setup.ts"],
          include: ["web/src/**/*.test.tsx", keyboard],
        },
      },
      {
        extends: true,
        test: {
          name: "cli",
          environment: "node",
          include: [cli],
          sequence: { groupOrder: 1 },
        },
      },
    ],
  },
});
