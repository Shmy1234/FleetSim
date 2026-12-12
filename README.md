# FleetSim

**Explore how a warehouse robot fleet responds when robots break down and aisles fail.** A seeded C++20 simulation compares local repair with global replanning; a React dashboard replays the resulting traces and explains their cost.

Warehouse failures affect more than one robot: a stopped agent can block an aisle, delay tasks and create a wait cycle. FleetSim makes those interactions inspectable, with conflict-free movement resolution and an independent collision checker.

![FleetSim desktop dark theme replay visualizer showing a steel-slate 16x11 warehouse stage, zoom controls, multi-lane failure timeline, and side-by-side replay metrics and failure schedule](docs/images/dashboard-dark.png)

_Chrome capture of the production build at tick 69 of the seeded `local-1` native replay. The blocked aisle appears on the grid and in the failure schedule. All counters shown are simulated._

| Light theme (1440px)                                                               | Mobile layout (375px)                                                                 |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| ![FleetSim desktop light theme replay visualizer](docs/images/dashboard-light.png) | ![FleetSim mobile replay visualizer at 375px width](docs/images/dashboard-mobile.png) |

## Try the demo

Use the included devcontainer, or install Node.js 22+, CMake 3.20+ and a C++20 compiler. On Windows, use a developer shell with the compiler available. From the repository root:

```sh
node tools/demo.mjs
```

This builds the native engine, generates both planner traces and paired benchmark runs, installs locked web dependencies if missing, and opens a local dashboard. `./demo.sh` and `./demo.ps1` run the same pipeline. Use `--no-serve` to generate data without opening a server; `--help` describes the command. No GoogleTest download is needed for the demo build.

The default **simulated scenario** uses 8 robots, 400 ticks and 10 scheduled failures. The replay uses seed 1; the comparison uses seeds 1 through 5 for both policies. These are scenario inputs, not performance results.

In the dashboard:

1. Choose local repair or global replanning in **Compare a run**, or toggle between **Dark theme** and **Light theme** (respecting system color-scheme preference by default).
2. Press **Play**, change playback speed, scrub to a tick, zoom or fit the warehouse stage (`100%`, `150%`, `200%`), or use keyboard shortcuts (`Space` play/pause, `Left`/`Right` step, `Home`/`End` jump).
3. Click any robot on the grid, pick one in **Inspect robot**, or open the **Robot table** to inspect recorded status, cell coordinates, and goal without relying on the canvas.
4. Click markers on the multi-lane failure timeline or rows in **Failure schedule** to jump to disruptions as they transition from `Scheduled` to `Active` to `Ended`.
5. Share or bookmark a specific view via URL query parameters (`?run=<id>&tick=<n>&speed=<1|4|16>&theme=<dark|light>`).
6. Compare simulated counters and measured execution time in the results table once native benchmarks are generated.

**Verification status:** the production build, 87 web and tool tests, and 86 native CTest cases passed locally. Playwright found zero axe violations or horizontal overflow at 1440 px and 375 px in both themes. Keyboard and reduced-motion checks passed. See the [v3 verification record](docs/design/v3-verification.md) for test coverage. The [simulation spec](docs/spec.md) remains a draft awaiting owner approval.

## What is implemented

- A generated warehouse grid, seeded task stream and seeded breakdown, blocked-aisle and slowdown schedules.
- Space-time A* with reservations and prioritized planning, with global replanning and failure-aware local repair policies.
- Execution-time conflict resolution, independent vertex/edge collision checking and wait-cycle deadlock detection.
- JSON metrics, frame-by-frame replay traces and paired-seed benchmark output.
- A steel-slate dark and warm-paper light replay workspace with a theme-aware 2D warehouse stage, zoom/fit controls, robot inspector and accessible robot table, bounded playback controls with visibility pause, keyboard shortcuts, non-overlapping multi-lane failure timeline markers, completion chart, URL deep-link state, methodology summary and responsive planner comparison table. Loading, empty and retryable error states are covered by tests; benchmark failures do not block replay.

## Architecture

```mermaid
flowchart LR
    Inputs[Map and seeded tasks / failures] --> Core[C++ simulation]
    Core --> Plan[Reservations and space-time A*]
    Plan --> Policy[Local repair or global replanning]
    Policy --> Moves[Conflict-free movement]
    Moves --> Checks[Independent collision and deadlock checks]
    Checks --> Core
    Core --> JSON[Trace and metrics JSON]
    Bench[Paired-seed benchmark runner] --> Core
    JSON --> Web[React / TypeScript replay dashboard]
    JSON --> Report[Markdown results report]
```

The browser consumes engine output; it does not reimplement the simulation. The core owns simulated ticks and injected randomness. The native benchmark runner measures elapsed wall time outside the core. See [architecture](docs/architecture.md) for module boundaries and tick order.

## Reproduce results

```sh
node tools/demo.mjs --no-serve
node tools/report.mjs web/public/data/bench.json
```

The report prints a deterministic Markdown table with mean and sample standard deviation, validating scenario metadata and confirming that every seed has unique local and global runs. Traces and benchmark JSON go to the ignored `web/public/data/` directory; intermediate generation files stay in ignored `artifacts/`. The runner validates staged trace and benchmark outputs and publishes data only after all runs succeed.

| Result                                                          | Provenance | Current evidence                                       |
| --------------------------------------------------------------- | ---------- | ------------------------------------------------------ |
| Completed tasks, replanning work, search expansions, wait ticks | Simulated  | Pending native execution; produced by `fleetsim_bench` |
| Collision and deadlock counts                                   | Simulated  | Pending native execution; produced by `fleetsim_bench` |
| Wall time per run in milliseconds                               | Measured   | Not measured here; produced by `fleetsim_bench`        |

No native results are checked in or inferred from test fixtures. A planner advantage has not been established. Hardware, compiler, map, seed and failure mix affect results; use the same build and scenarios for a comparison.

For custom scenarios, run the native executables built in `build/demo/` (or `build/demo/Release/` on Windows):

```sh
build/demo/fleetsim_cli --planner local --robots 6 --ticks 300 --seed 7 --failures 6 --trace web/public/data/trace-local-7.json
build/demo/fleetsim_bench --robots 6 --ticks 300 --failures 6 --seeds 5
node tools/build-manifest.mjs web/public/data
```

The benchmark prints JSON to stdout; save it as `web/public/data/bench.json` when updating the browser comparison. Regenerate all traces with the same scenario settings to keep comparisons meaningful.

## Development and checks

```sh
npm ci
npm run dev
npm run format:check
npm run typecheck
npm test
npm run build
```

`npm run dev` alone shows the empty state until native data is generated. In the devcontainer or Linux CI, `./verify --fast` also runs documentation/hygiene checks, builds C++ with CMake and runs CTest. C++ tests fetch pinned GoogleTest from GitHub. [Environment details](docs/environment.md) and [current verification evidence](PROGRESS.md) describe the toolchain requirements and remaining gaps.

## Limitations

This is a discrete grid simulation, with no physics, sensors, physical-robot validation or claim of warehouse deployment. Prioritized planning is not an optimal MAPF solver. Rolling-horizon CBS, live WASM execution, interactive failure injection and a defined recovery-time metric are not implemented. Manual screen-reader walkthroughs and owner acceptance tests remain pending.
