import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import lighthouse from "lighthouse";
import * as chromeLauncher from "chrome-launcher";

const PORT = Number(process.env.LIGHTHOUSE_PORT || 3171);
const env = { ...process.env, DATABASE_URL: process.env.DATABASE_URL ?? "pglite://.data/lighthouse", BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET ?? "lighthouse-secret-lighthouse-secret-12", BETTER_AUTH_URL: `http://localhost:${PORT}` };
const server = spawn("npm", ["run", "start", "--", "-p", String(PORT)], { env, shell: true, stdio: "ignore" });

async function waitForServer() {
  for (let i = 0; i < 120; i += 1) {
    try {
      const res = await fetch(`http://localhost:${PORT}/`);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("server did not start");
}

let chrome;
let failed = false;
try {
  await waitForServer();
  chrome = await chromeLauncher.launch({ chromePath: chromium.executablePath(), chromeFlags: ["--headless=new", "--no-sandbox"] });
  const result = await lighthouse(`http://localhost:${PORT}/`, { port: chrome.port, output: "json", onlyCategories: ["performance", "accessibility", "best-practices", "seo"] });
  const scores = Object.fromEntries(Object.entries(result.lhr.categories).map(([key, value]) => [key, Math.round((value.score ?? 0) * 100)]));
  writeFileSync("lighthouse-report.json", JSON.stringify(scores, null, 2));
  console.log(JSON.stringify(scores));
  failed = scores.performance < 90 || scores.accessibility < 90;
} finally {
  if (chrome) await chrome.kill();
  if (process.platform === "win32") spawn("taskkill", ["/pid", String(server.pid), "/t", "/f"], { stdio: "ignore" });
  else server.kill();
}
process.exit(failed ? 1 : 0);
