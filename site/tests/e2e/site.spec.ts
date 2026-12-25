import { expect, test } from "@playwright/test";
import { enterDemo, expectAccessible } from "./helpers";

const FEATURES = ["scenarios", "replay", "metrics", "compare"] as const;
const RUN = "local-r8-f10-s1";

test("home tells the story and passes axe", async ({ page }) => {
  await page.goto("/");
  const results = page.getByRole("region", { name: "Simulation results" });
  await expect(results).toContainText("Across 36 simulated runs, the fleet completed 2,390 tasks with 180 injected failures, 0 collisions and 0 deadlocks.");
  await expect(results).toContainText("original planner. In its separate five-seed benchmark");
  await expect(results).toContainText("local repair averaged 266 wait ticks per run versus 303.4 for global replanning.");
  await expect(results).toContainText("the same benchmark reversed: local repair averaged 319.2 wait ticks versus 312.4 for global replanning.");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("warehouse fleet");
  await expect(page.getByRole("link", { name: /try the demo/i }).first()).toBeVisible();
  await expectAccessible(page);
  for (const path of ["/privacy", "/terms", "/ai", "/download", "/sign-in", "/sign-up"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectAccessible(page);
  }
});

test("sign-up creates a workspace with the sample folder", async ({ page }) => {
  await page.goto("/sign-up");
  await page.getByLabel("Name").fill("Test Pilot");
  await page.getByLabel("Email").fill(`pilot-${Date.now()}@example.com`);
  await page.getByLabel("Password").fill("correct-horse-42");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Welcome back, Test");
  await page.goto("/app/library");
  await page.getByRole("link", { name: "Getting started" }).click();
  await expect(page.getByRole("list", { name: "Library items" }).getByRole("listitem")).toHaveCount(3);
  await expect(page.getByRole("button", { name: "New folder" })).toBeVisible();
  await page.goto("/app/replay/local-r12-f10-s2");
  await page.getByRole("button", { name: "Save to library" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saved to your library" })).toBeVisible();
});

test("guest demo opens a read-only workspace", async ({ page }) => {
  await enterDemo(page);
  await expect(page.getByText("You are in the shared demo workspace")).toBeVisible();
  await expectAccessible(page);
  await page.goto("/app/library");
  await expect(page.getByRole("button", { name: "New folder" })).toHaveCount(0);
  const items = page.getByRole("list", { name: "Library items" }).getByRole("listitem");
  await expect(items.first()).toBeVisible();
  await items.first().click({ position: { x: 8, y: 8 } });
  await expect(page.getByRole("link", { name: "Duplicate to my workspace" })).toBeVisible();
  await expectAccessible(page);
  await page.goto("/app/library?view=starred");
  await expect(items.first()).toBeVisible();
});

test("every feature page renders real run data", async ({ page }) => {
  await enterDemo(page);
  for (const feature of FEATURES) {
    await page.goto(`/app/${feature}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("Simulated data from seeded FleetSim engine runs.")).toBeVisible();
    await expectAccessible(page);
    await page.goto(`/app/${feature}/${RUN}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectAccessible(page);
  }
  await page.goto(`/app/replay/${RUN}?t=120`);
  await expect(page.getByText("120 / 400")).toBeVisible();
  await page.getByRole("button", { name: "Next tick" }).click();
  await expect(page.getByText("121 / 400")).toBeVisible();
  for (const path of ["/app/ask", "/app/settings"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectAccessible(page);
  }
  await page.goto("/app/replay/not-a-run");
  await expect(page.getByRole("heading", { name: "Not found" })).toBeVisible();
});

test("shortcuts open the palette and the ask panel", async ({ page }) => {
  await enterDemo(page);
  const trigger = page.getByRole("button", { name: /Search pages and runs/i });
  await trigger.focus();
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Command palette" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Shift+Tab");
  await expect(dialog.locator(":focus")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox", { name: "Search pages and runs" }).fill("compare");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/app\/compare$/);
  await page.keyboard.press("Control+j");
  await expect(page.getByRole("dialog", { name: "Ask the copilot" })).toBeVisible();
});

test("the AI copilot answers with citations, then hits the daily cap", async ({ page }) => {
  await enterDemo(page, "/app/ask");
  const ask = async (text: string) => {
    await page.getByLabel("Ask the copilot").fill(text);
    const send = page.getByRole("button", { name: "Send" });
    await expect(send).toBeEnabled();
    await send.click();
    await expect(send).toBeEnabled();
  };
  await ask("Why do 8 robots with 10 failures stall?");
  await expect(page.getByRole("link", { name: /\[1\]/ }).first()).toBeVisible();
  await expect(page.getByText("No OpenAI key is configured")).toBeVisible();
  await ask("Twelve robots, which planner copes better?");
  await ask("A small fleet with no failures");
  await expect(page.getByRole("link", { name: /\[1\]/ })).not.toHaveCount(0);
  await ask("One more question");
  await expect(page.getByRole("status").filter({ hasText: /used all|today|answers/i }).last()).toBeVisible();
  await expect(page.getByText("AI questions left today").locator("..")).toContainText("0");
});
