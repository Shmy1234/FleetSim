import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { getByRole, findByText, findByRole, fireEvent } from "@testing-library/dom";

import { readFileSync, renameSync } from "node:fs";

const [, , url, engine, oracle] = process.argv;
const html = await (await fetch(url)).text();
const { window } = new JSDOM(html, { url, runScripts: "outside-only", pretendToBeVisual: true });
const { document } = window;
let response;
window.fetch = (path, options) => {
  const request = fetch(new URL(path, url), options);
  if (options?.method === "POST") response = request.then((result) => result.clone());
  return request;
};
async function submit(button, status) {
  response = undefined;
  button.click();
  assert(response, "Expected an engine request");
  const result = await response;
  const body = await result.json();
  assert.equal(result.status, status, body.error);
  return body;
}
window.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, { get: () => () => {} });
const button = (name) => getByRole(document.body, "button", { name });
const tick = (n) => findByRole(document.body, "img", { name: new RegExp("Tick " + n + "\\b") });
try {
  window.eval(await (await fetch(document.querySelector("script").src)).text());
  await tick(0);
  await findByText(document.body, "Recorded replay");
  assert.equal(getByRole(document.body, "combobox", { name: "Compare a run" }).value, "global-1");
  const rotate = button("Rotate left");
  rotate.focus();
  assert.equal(document.activeElement, rotate);
  assert(fireEvent.keyDown(rotate, { key: " ", code: "Space" }));
  rotate.click();
  await findByText(document.body, /Heading 20/);
  button("Plan").click();
  await findByRole(document.body, "img", { name: /Tick 0:/ });
  fireEvent.keyDown(window, { key: "ArrowRight" });
  await tick(1);
  const input = getByRole(document.body, "spinbutton", { name: "Aisle X" });
  input.focus();
  assert(fireEvent.keyDown(input, { key: "End" }));
  await tick(1);
  fireEvent.change(input, { target: { value: "1" } });
  fireEvent.change(getByRole(document.body, "spinbutton", { name: "Aisle Y" }), {
    target: { value: "1" },
  });
  button("Run engine with blocked aisle").click();
  assert.match((await findByRole(document.body, "alert")).textContent, /shelf/);
  const key = (key) => fireEvent.keyDown(window, { key });
  key("ArrowLeft");
  await tick(0);
  key("End");
  await tick(400);
  key("Home");
  await tick(0);
  key(" ");
  await findByRole(document.body, "button", { name: "Pause" });
  key(" ");
  await findByRole(document.body, "button", { name: "Play" });
  fireEvent.change(input, { target: { value: "0" } });
  fireEvent.change(getByRole(document.body, "spinbutton", { name: "Aisle Y" }), {
    target: { value: "7" },
  });
  const run = button("Run engine with blocked aisle");
  const disabled = engine + ".disabled";
  renameSync(engine, disabled);
  try {
    await submit(run, 503);
    await findByText(document.body, /Engine unavailable/);
    key("ArrowRight");
    await tick(1);
  } finally {
    renameSync(disabled, engine);
  }
  const actual = await submit(run, 200);
  await findByText(document.body, "Back to recorded run");
  await findByText(document.body, "New simulation");
  assert.match((await tick(0)).getAttribute("aria-label"), /Injected simulation/);
  button("Plan").click();
  await findByRole(document.body, "img", { name: /^Tick 0:.*Injected simulation/ });
  const expected = JSON.parse(readFileSync(oracle, "utf8"));
  assert.deepEqual(actual, expected);
  const { frames } = expected;
  const blocked = frames.filter((frame) => frame.blocked.length);
  const replans = blocked.reduce((sum, f) => sum + f.replanned - frames[f.t - 1].replanned, 0);
  const audit = getByRole(document.body, "region", { name: "Replay audit" }).textContent;
  assert(audit.includes(`${frames.length} injected frames`));
  assert(audit.includes(`${blocked.length} ticks, with ${replans} robot replans`));
  assert(audit.includes("No vertex, swap, wall, blocked-aisle or jump violations"));
  const event = expected.failures.find((f) => f.kind === "blocked_aisle" && f.start === 40);
  const jump = button(
    new RegExp(
      `Blocked aisle .*cell ${event.cell.join(",")} .*ticks 40 to ${40 + event.duration}\\.`,
    ),
  );
  jump.click();
  await tick(40);
  await findByText(document.body, /Cell open in frame 40/);
  assert.equal(jump.getAttribute("aria-current"), "step");
  key("ArrowRight");
  await tick(41);
  await findByText(document.body, /Cell blocked in frame 41/);
  const slider = getByRole(document.body, "slider", { name: "Simulation tick" });
  fireEvent.change(slider, { target: { value: "139" } });
  await tick(139);
  assert.equal(jump.getAttribute("aria-current"), "step");
  key("ArrowRight");
  await tick(140);
  assert.equal(jump.getAttribute("aria-current"), null);
  await findByText(document.body, /Cell blocked in frame 140/);
  key("ArrowRight");
  await tick(141);
  await findByText(document.body, /Cell open in frame 141/);
  key("End");
  await tick(400);
  const last = frames.at(-1);
  const metrics = [...document.querySelectorAll(".stats dd")].map((dd) =>
    Number(dd.textContent.replaceAll(",", "")),
  );
  assert.deepEqual(metrics, [
    last.completed,
    last.collisions,
    last.deadlocks,
    last.replanned,
    last.expansions,
  ]);
  console.log(expected.planner, expected.seed, metrics, audit);
  button("Back to recorded run").click();
  await tick(0);
  await findByText(document.body, "Recorded replay");
  assert.match((await tick(0)).getAttribute("aria-label"), /Recorded simulation/);
  console.log("Bundled keyboard, shelf rejection, engine recovery and native replay passed");
} finally {
  window.close();
}
