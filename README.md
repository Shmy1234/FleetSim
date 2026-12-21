# FleetSim | Failure recovery, one robot and one tick at a time

**A failed robot can block an aisle, delay an entire fleet and create a wait cycle.**
**FleetSim compares local repair with global replanning in a seeded C++20 engine, then makes every recorded tick and planning cost inspectable.**

`C++20` / `CMake 3.20+` / `React + TypeScript` / `Node.js 22+` / `128 web/tool + 99 CTest cases`

**Static warehouse routing.** FleetSim solved all three standard 100-agent prefixes before and after an aisle closure. Both repair policies finished the small prefixes in 198 and 200 ticks and the large prefix in 378. PIBT also solved the large map in 378 ticks. All returned FleetSim plans were conflict-free. The 250- and 500-agent plans were incomplete, and both solvers timed out at 1,000. [Matched results and limitations](docs/warehouse-repair.md) | [Original benchmark](docs/warehouse.md)

**Lifelong simulation.** The [published replays](site/data/runs/index.json) recorded 2,390 deliveries. The revised planner completed **3,074 deliveries over 14,400 ticks** on the same grid with 180 failures, zero collisions and zero detected deadlocks. In the separate five-seed test, both policies waited more and local repair lost two deliveries. [Regression results](docs/warehouse-repair.md#lifelong-simulation)

## In short

*Warehouse robot fleet simulation.* I built FleetSim, an interactive warehouse robot simulator that reroutes robots when their paths become blocked. I implemented and compared fleet-wide replanning with targeted route repair. Across fifty simulated failures, targeted repair reduced average robot waiting from just over three hundred time steps to two hundred sixty-six, although it took longer to compute. I measured both sides of that trade-off.

**Walkthrough video:** [watch the two-minute demo](docs/media/walkthrough.mp4). It walks through the real app, the key code and the measured results, with music, sound effects and burned-in captions. An [SRT copy](docs/media/walkthrough.srt) and the [image credits](docs/media/walkthrough-credits.md) are alongside.

## Local distribution

Extract the platform ZIP and run `node start.mjs` with Node 22+. Open the printed URL for the 3D view, Plan fallback and live C++ fault injection. See [keyboard and launcher instructions](docs/distribution.md).

To build from source, use Python 3.11+, Node 22+, CMake 3.20+ and a C++20 compiler in a developer shell. Run `npm ci` then `python tools/release.py`. The script regenerates both replays and the benchmark, builds the web app, then tests a temporary extraction before publishing the ZIP and SHA-256 under `artifacts/release/`. Archive order and timestamps are fixed. Measured benchmark times and native builds can change the digest.

![FleetSim replay at tick 69 with the recorded aisle blockage on the 16x11 warehouse grid, the replay rail below the map, and the event inspector, replay metrics and failure schedule on the right](docs/images/dashboard-dark.png)

_Chrome capture of the production build at tick 69 of the seeded `local-1` native replay. The blocked aisle appears on the grid and in the failure schedule. All counters shown are simulated._

## Hosted web app

The [`site/`](site) folder is a Next.js app over the same 36 seeded runs: replay, fleet metrics, compare, scenario drafting, a saved library and a copilot that opens the nearest run. **Try the demo** signs into a shared, read-only workspace that resets every night.

| Home | Warehouse replay at tick 70 | Phone |
|---|---|---|
| ![Home page with the live recorded-run board beside the headline](site/docs/screenshots/home-light-desktop.png) | ![Replay of local-r8-f10-s1 at tick 70 with the blocked aisle highlighted in the failure schedule](site/docs/screenshots/replay-dark-desktop.png) | ![Home page at 390 px in dark mode](site/docs/screenshots/home-dark-phone.png) |

### Look and motion

- The hero plays a 140-tick window of the recorded `local-r8-f10-s1` run on a glass panel, and its counters come straight from the trace. It pauses when it leaves the screen or the tab is hidden.
- In replay and compare, robots glide between recorded cells instead of jumping. Jumping to a failure lands on the first frame where it is visible.
- Headline totals count up, cards and charts animate in as you scroll, and app pages fade in on navigation. Cards lift on hover.
- Parallax warehouse racks and drifting fog sit behind the hero, under a fine grain overlay, with Barlow Condensed as the display face.
- With `prefers-reduced-motion` set, every animation is off and the final values show immediately. Every number shown comes from the seeded runs.

### Run it locally

```sh
cd site
npm ci
cp .env.example .env.local
npm run dev
```

`DATABASE_URL` can be left empty to use an embedded PGlite database. Variables are listed in [`site/.env.example`](site/.env.example). Checks: `npm run lint`, `npm run types`, `npm test`, `npm run build`, `npm run e2e`.

## Headline Performance & Verification Metrics

Historical results before the [planner revision](docs/warehouse-repair.md) from `node tools/report.mjs web/public/data/bench.json` after `node tools/demo.mjs --no-serve` on 2026-12-11: MSVC 14.44 Release build with Ninja on an AMD Ryzen 7 5825U under Windows 11. Scenario: 8 robots, 400 ticks, 10 scheduled failures, seeds 1 to 5 for both planners. Values are mean +/- sample standard deviation.

| Metric             | Provenance | Local repair        | Global replanning  |
| ------------------ | ---------- | ------------------- | ------------------ |
| Tasks completed    | simulated  | 95.4 +/- 1.9        | 94.0 +/- 4.6       |
| Robots replanned   | simulated  | 576.2 +/- 123.5     | 809.8 +/- 144.9    |
| Search expansions  | simulated  | 24273.0 +/- 10733.7 | 18209.8 +/- 5969.2 |
| Robot wait ticks   | simulated  | 266.0 +/- 126.2     | 303.4 +/- 112.7    |
| Deadlocks detected | simulated  | 0.0 +/- 0.0         | 0.0 +/- 0.0        |
| Collisions         | simulated  | 0.0 +/- 0.0         | 0.0 +/- 0.0        |
| Wall time (ms)     | measured   | 91.2 +/- 35.1       | 72.7 +/- 24.8      |

The simulated rows are deterministic for these seeds: a second run reproduced them exactly. Wall time is measured per run by `fleetsim_bench` and varies between runs and machines; an earlier run on the same machine gave 90.1 +/- 31.1 ms and 81.8 +/- 36.8 ms. The dashboard reads the same `bench.json` and adds the paired difference (local minus global on the same seed).

Local repair replanned fewer robots than global replanning on all five seeds, and used more search expansions on four of five. Task completion overlaps within one standard deviation. Five seeds on one map do not establish a general planner advantage, and these grid simulations say nothing about physical robots. Hardware, compiler, map, seed and failure mix affect results; use the same build and scenarios for a comparison.


Reproduce the native traces, five-seed paired benchmark and exact report table:

```sh
node tools/demo.mjs --no-serve
node tools/report.mjs web/public/data/bench.json
```

| Verification | Recorded result | Provenance |
|---|---|---|
| Web and orchestration | 127 tests pass | measured locally |
| Native engine | 90 CTest cases pass | measured locally |
| Trace safety across all 10 benchmark runs | 0 collisions; 0 deadlocks | simulated, independent checker and wait-cycle detector |
| Production UI | Zero axe violations and horizontal overflow at 1440 px and 375 px, both themes | measured, scripted Playwright checks |

[Verification record](docs/design/v3-verification.md) and [current evidence](PROGRESS.md) describe coverage. Manual screen-reader validation and owner acceptance remain pending.

## Key Engineering Highlights & Tradeoffs

- **Space-time A* with reservations.** Prioritized planning coordinates cells across ticks. Local repair limits which robots are replanned; the global policy provides a same-seed comparator. Fewer replanned robots did not mean less search work or lower wall time in this benchmark.
- **Recovery with independent safety checks.** Seeded breakdowns, blocked aisles and slowdowns feed execution-time conflict resolution. A separate checker detects vertex and edge collisions, and wait-cycle detection exposes deadlocks.
- **One engine, inspectable evidence.** C++ owns ticks and injected randomness; the native benchmark runner measures elapsed wall time outside the core. The browser replays JSON rather than implementing another simulator.
- **Publish only complete data.** The demo runner validates staged traces and benchmark output before publishing. The report rejects inconsistent scenario metadata and duplicate or missing policy/seed pairs; benchmark loading failure does not block replay.

## System Architecture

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

| Boundary | Real modules | Responsibility |
|---|---|---|
| Planning | [path_search.cpp](src/path_search.cpp), [reservation_table.cpp](src/reservation_table.cpp), [replan_policy.cpp](src/replan_policy.cpp) | Space-time search, reservations and recovery policy |
| Execution and safety | [simulation.cpp](src/simulation.cpp), [movement.cpp](src/movement.cpp), [collision_checker.cpp](src/collision_checker.cpp), [deadlock_detector.cpp](src/deadlock_detector.cpp) | Tick order, movement conflicts and independent checks |
| Evidence pipeline | [demo.mjs](tools/demo.mjs), [report.mjs](tools/report.mjs), [build-manifest.mjs](tools/build-manifest.mjs) | Native generation, paired report and trace manifest |
| Replay | [App.tsx](web/src/App.tsx), [recordedBlockage.ts](web/src/recordedBlockage.ts) | Accessible inspection and recorded failure walkthrough |

## 60-Second Interactive Demo

Use the included devcontainer, or install Node.js 22+, CMake 3.20+ and a C++20 compiler. On Windows, use a developer shell with the compiler available. From the repository root:

```sh
node tools/demo.mjs
```

This builds the native engine, generates both planner traces and paired benchmark runs, installs locked web dependencies if missing, and opens a local dashboard. `./demo.sh` and `./demo.ps1` run the same pipeline. Use `--no-serve` to generate data without opening a server; `--help` describes the command. No GoogleTest download is needed for the demo build.

The default **simulated scenario** uses 8 robots, 400 ticks and 10 scheduled failures. The replay uses seed 1; the comparison uses seeds 1 through 5 for both policies. These are scenario inputs, not performance results.

In the dashboard:

1. Choose local repair or global replanning in **Compare a run**, or toggle between **Dark theme** and **Light theme** (respecting system color-scheme preference by default).
2. Press **Watch aisle blockage** to play the recorded ticks around the first blocked aisle in the run, with the nearest moving robot selected and its recent recorded cells drawn as a trail. The excerpt stops when the aisle is recorded open again. With reduced motion it shows the first blocked frame instead.
3. Press **Play**, change playback speed, scrub to a tick, zoom or fit the warehouse stage (`100%`, `150%`, `200%`), or use keyboard shortcuts (`Space` play/pause, `Left`/`Right` step, `Home`/`End` jump).
4. Click any robot on the grid, pick one in **Inspect robot**, or open the **Robot table** to inspect recorded status, cell coordinates, and goal without relying on the canvas.
5. Click markers on the multi-lane failure timeline or rows in **Failure schedule** to jump to disruptions as they transition from `Scheduled` to `Active` to `Ended`.
6. Share or bookmark a specific view via URL query parameters (`?run=<id>&tick=<n>&speed=<1|4|16>`).
7. Compare simulated counters and measured execution time in the planner comparison table.

For a short walkthrough, spend the first 20 seconds on **Watch aisle blockage**, the next 20 inspecting a robot and scrubbing the failure timeline, and the last 20 comparing planning work and measured runtime. The recorded excerpt covers ticks 64-89: cell (0, 7) is first recorded blocked at tick 69 and opens again at tick 89. It shows recorded cells and a recent trail; the trace contains no planned detours. [Video click path](docs/video-notes.md).

| Completion chart and planner comparison at 1440 px | Mobile replay at 390 px | Mobile inspector at 390 px |
|---|---|---|
| ![Completion chart and paired planner comparison table](docs/images/dashboard-light.png) | ![Mobile replay with the aisle blockage selected](docs/images/dashboard-mobile.png) | ![Mobile event inspector, replay metrics and failure schedule](docs/images/dashboard-mobile-inspector.png) |

## Verification & Reproducibility

```sh
npm ci
npm run dev
npm run format:check
npm run typecheck
npm test
npm run build
```

`npm run dev` alone shows the empty state until native data is generated. In the devcontainer or Linux CI, `./verify --fast` also runs documentation/hygiene checks, builds C++ with CMake and runs CTest. C++ tests fetch pinned GoogleTest from GitHub. [Environment details](docs/environment.md) and [current verification evidence](PROGRESS.md) describe the toolchain requirements and remaining gaps.

```sh
python scripts/guard.py docs
python scripts/guard.py hygiene
```

The recorded local pass comprises **127 web/tool tests and 90 native CTest cases**. `npm run format:check` checks `web/`; README formatting can be checked separately with `npx prettier --check README.md`. Playwright also exercised reduced motion, keyboard controls, viewport pause, forced colors and retryable loading states; those checks do not establish accessibility conformance.

```sh
node tools/demo.mjs --no-serve
node tools/report.mjs web/public/data/bench.json
```

The report prints a deterministic Markdown table with mean and sample standard deviation, validating scenario metadata and confirming that every seed has unique local and global runs. Traces and benchmark JSON go to the ignored `web/public/data/` directory; intermediate generation files stay in ignored `artifacts/`. The runner validates staged trace and benchmark outputs and publishes data only after all runs succeed.



For custom scenarios, run the native executables built in `build/demo/` (or `build/demo/Release/` on Windows):

```sh
build/demo/fleetsim_cli --planner local --robots 6 --ticks 300 --seed 7 --failures 6 --trace web/public/data/trace-local-7.json
build/demo/fleetsim_bench --robots 6 --ticks 300 --failures 6 --seeds 5
node tools/build-manifest.mjs web/public/data
```

The benchmark prints JSON to stdout; save it as `web/public/data/bench.json` when updating the browser comparison. Regenerate all traces with the same scenario settings to keep comparisons meaningful.

## Scope & Limitations

This is a discrete grid simulation, with no physics, sensors, physical-robot validation or claim of warehouse deployment. Prioritized planning is not an optimal MAPF solver. Rolling-horizon CBS, live WASM execution, interactive failure injection and a defined recovery-time metric are not implemented. Manual screen-reader walkthroughs and owner acceptance tests remain pending.
