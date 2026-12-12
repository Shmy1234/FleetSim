import { execFile } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const SCENARIO = { robots: 8, ticks: 400, failures: 10 };
const MAX_BLOCKS = 4;
const MAX_SEED = 1e6;
const isCount = (value, max) =>
  typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= max;
function parseBlock(value) {
  if (typeof value !== "object" || value === null)
    return { ok: false, error: "block is not an object" };
  const { x, y, start, duration } = value;
  if (!isCount(x, 64) || !isCount(y, 64)) return { ok: false, error: "block cell out of range" };
  if (!isCount(start, SCENARIO.ticks - 1)) return { ok: false, error: "block start out of range" };
  if (!isCount(duration, SCENARIO.ticks) || duration === 0) {
    return { ok: false, error: "block duration must be 1 to 400 ticks" };
  }
  return { ok: true, value: { x, y, start, duration } };
}
function parseRunRequest(body) {
  if (typeof body !== "object" || body === null)
    return { ok: false, error: "body must be an object" };
  const { planner, seed, blocks } = body;
  if (planner !== "global" && planner !== "local")
    return { ok: false, error: "planner must be global or local" };
  if (!isCount(seed, MAX_SEED)) return { ok: false, error: "seed must be an integer 0 to 1000000" };
  if (!Array.isArray(blocks) || blocks.length > MAX_BLOCKS) {
    return { ok: false, error: `blocks must be a list of at most ${MAX_BLOCKS}` };
  }
  const parsed = [];
  for (const block of blocks) {
    const result = parseBlock(block);
    if (!result.ok) return result;
    parsed.push(result.value);
  }
  return { ok: true, value: { planner, seed, blocks: parsed } };
}
function cliArguments(request, tracePath) {
  return [
    "--planner",
    request.planner,
    "--robots",
    String(SCENARIO.robots),
    "--ticks",
    String(SCENARIO.ticks),
    "--failures",
    String(SCENARIO.failures),
    "--seed",
    String(request.seed),
    "--trace",
    tracePath,
    ...request.blocks.flatMap((block) => [
      "--block",
      `${block.x},${block.y},${block.start},${block.duration}`,
    ]),
  ];
}
const json = (status, value) => ({
  status,
  body: JSON.stringify(value),
});
function runSimulation(request, engine) {
  if (!existsSync(engine.executable)) {
    return Promise.resolve(
      json(503, { error: "Engine unavailable. Restore the packaged CLI or build the engine." }),
    );
  }
  mkdirSync(engine.workDir, { recursive: true });
  const dir = mkdtempSync(join(engine.workDir, "run-"));
  const tracePath = join(dir, "trace.json");
  return new Promise((done) => {
    execFile(
      engine.executable,
      cliArguments(request, tracePath),
      { timeout: 6e4 },
      (error, _out, stderr) => {
        const code = error && "code" in error ? error.code : 0;
        try {
          if (code === 2) done(json(400, { error: stderr.trim() || "Rejected by the engine" }));
          else if (code !== 0 && code !== 3) done(json(500, { error: "Engine run failed" }));
          else done({ status: 200, body: readFileSync(tracePath, "utf8") });
        } catch {
          done(json(500, { error: "Cannot read engine trace" }));
        } finally {
          try {
            rmSync(dir, { recursive: true, force: true });
          } catch {
            console.error("Could not remove temporary engine output");
          }
        }
      },
    );
  });
}
function readBody(request) {
  return new Promise((done) => {
    let size = 0;
    const chunks = [];
    request.on("error", () => done(null));
    request.on("aborted", () => done(null));
    request.on("data", (chunk) => {
      size += chunk.length;
      if (size > 4096) done(undefined);
      else chunks.push(chunk);
    });
    request.on("end", () => {
      try {
        done(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        done(null);
      }
    });
  });
}
function defaultEngine(root = fileURLToPath(new URL("..", import.meta.url))) {
  const name = process.platform === "win32" ? "fleetsim_cli.exe" : "fleetsim_cli";
  return {
    executable: process.env.FLEETSIM_CLI ?? resolve(root, "build", name),
    workDir: resolve(root, "artifacts"),
  };
}
async function handle(engine, request, response) {
  const send = ({ status, body }) => {
    response.statusCode = status;
    response.setHeader("Content-Type", "application/json");
    response.end(body);
  };
  if (request.method !== "POST") return send(json(405, { error: "POST only" }));
  const body = await readBody(request);
  if (body === undefined) return send(json(413, { error: "Body exceeds 4096 bytes" }));
  const parsed = parseRunRequest(body);
  if (!parsed.ok) return send(json(400, { error: parsed.error }));
  try {
    send(await runSimulation(parsed.value, engine));
  } catch {
    send(json(500, { error: "Cannot start simulation" }));
  }
}
function simApiPlugin(engine) {
  const mount = (server) => {
    server.middlewares.use("/api/run", (request, response) => {
      void handle(engine, request, response);
    });
  };
  return { name: "fleetsim-sim-api", configureServer: mount, configurePreviewServer: mount };
}
export {
  handle,
  SCENARIO,
  cliArguments,
  defaultEngine,
  parseRunRequest,
  runSimulation,
  simApiPlugin,
};
