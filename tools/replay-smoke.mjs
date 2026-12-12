import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { getByRole, findByText, findByRole, fireEvent } from "@testing-library/dom";

const url = process.argv[2];
const html = await (await fetch(url)).text();
const { window } = new JSDOM(html, { url, runScripts: "outside-only", pretendToBeVisual: true });
const { document } = window;
window.fetch = (path, options) => fetch(new URL(path, url), options);
window.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, { get: () => () => {} });
const button = (name) => getByRole(document.body, "button", { name });
const tick = (n) => findByRole(document.body, "img", { name: new RegExp("Tick " + n + "\\b") });
try {
  window.eval(await (await fetch(document.querySelector("script").src)).text());
  await tick(0);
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
  console.log("Bundled replay camera, plan, keyboard and shelf alert passed");
} finally {
  window.close();
}
