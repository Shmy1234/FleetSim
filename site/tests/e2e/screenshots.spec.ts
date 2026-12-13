import { mkdirSync } from "node:fs";
import { test } from "@playwright/test";
import { enterDemo } from "./helpers";

const OUT = "docs/screenshots";
const VIEWPORTS = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };
const PAGES = [
  { name: "home", path: "/", demo: false },
  { name: "replay", path: "/app/replay/local-r8-f10-s1?t=140", demo: true },
  { name: "library", path: "/app/library", demo: true },
];

for (const theme of ["light", "dark"] as const) {
  for (const [device, viewport] of Object.entries(VIEWPORTS)) {
    test(`screenshots ${theme} ${device}`, async ({ page }) => {
      mkdirSync(OUT, { recursive: true });
      await page.setViewportSize(viewport);
      await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await enterDemo(page);
      for (const entry of PAGES) {
        await page.goto(entry.path);
        await page.waitForLoadState("networkidle");
        await page.screenshot({ path: `${OUT}/${entry.name}-${theme}-${device}.png` });
      }
    });
  }
}
