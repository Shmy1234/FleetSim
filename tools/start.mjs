import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { handle } from "./simApi.mjs";

const local = (name) => fileURLToPath(new URL(name, import.meta.url));
const engine = {
  executable: local(process.platform === "win32" ? "fleetsim_cli.exe" : "fleetsim_cli"),
  workDir: tmpdir(),
};
const types = {
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
  json: "application/json",
};
const files = new Map(
  JSON.parse(readFileSync(local("files.json"), "utf8")).map((name) => [
    "/" + name,
    readFileSync(local("web/" + name)),
  ]),
);
let busy = false;
export const server = createServer(async (req, res) => {
  const fail = (code, error) =>
    res.writeHead(code, { "Content-Type": "application/json" }).end(JSON.stringify({ error }));
  const host = "127.0.0.1:" + server.address().port;
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'",
  );
  if (req.headers.host !== host || (req.headers.origin && req.headers.origin !== "http://" + host))
    return fail(403, "Local requests only");
  const path = req.url.split("?")[0];
  if (path === "/api/run") {
    if (req.method !== "POST") return fail(405, "POST only");
    if (req.headers["content-type"]?.split(";")[0] !== "application/json")
      return fail(415, "JSON required");
    if (busy) return fail(429, "Engine busy. Retry shortly.");
    busy = true;
    try {
      await handle(engine, req, res);
    } finally {
      busy = false;
    }
    return;
  }
  const name = path === "/" ? "/index.html" : path;
  if (!files.has(name)) return fail(404, "Unknown file");
  if (!["HEAD", "GET"].includes(req.method)) return fail(405, "GET only");
  res.writeHead(200, { "Content-Type": types[name.split(".").at(-1)] }).end(files.get(name));
});
server.requestTimeout = 10000;
server.setTimeout(70000, (socket) => socket.destroy());
server.listen(0, "127.0.0.1", () => console.log("http://127.0.0.1:" + server.address().port));
