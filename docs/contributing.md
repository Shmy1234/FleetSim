# FleetSim contributor guide

Run commands from the repository root. Use `./verify --fast` before commits and `./verify --full` on a clean branch before review. [Package checks](replay-check.md) cover the local server.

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

The browser consumes engine output; it does not reimplement the simulation. The core owns simulated ticks and injected randomness. The native benchmark runner measures elapsed wall time outside the core. See [architecture](architecture.md) for module boundaries and tick order.

| Boundary | Real modules | Responsibility |
|---|---|---|
| Planning | [path_search.cpp](../src/path_search.cpp), [reservation_table.cpp](../src/reservation_table.cpp), [replan_policy.cpp](../src/replan_policy.cpp) | Space-time search, reservations and recovery policy |
| Execution and safety | [simulation.cpp](../src/simulation.cpp), [movement.cpp](../src/movement.cpp), [collision_checker.cpp](../src/collision_checker.cpp), [deadlock_detector.cpp](../src/deadlock_detector.cpp) | Tick order, movement conflicts and independent checks |
| Evidence pipeline | [demo.mjs](../tools/demo.mjs), [report.mjs](../tools/report.mjs), [build-manifest.mjs](../tools/build-manifest.mjs) | Native generation, paired report and trace manifest |
| Replay | [App.tsx](../web/src/App.tsx), [recordedBlockage.ts](../web/src/recordedBlockage.ts) | Accessible inspection and recorded failure walkthrough |

## 60-Second Interactive Demo

Use the included devcontainer, or install Node.js 22+, CMake 3.20+ and a C++20 compiler. On Windows, use a developer shell with the compiler available. From the repository root:

```sh
node tools/demo.mjs
```

This builds the native engine, generates both planner traces and paired benchmark runs, installs locked web dependencies if missing, and opens a local dashboard. `./demo.sh` and `./demo.ps1` run the same pipeline. Use `--no-serve` to generate data without opening a server; `--help` describes the command. No GoogleTest download is needed for the demo build.

The default **simulated scenario** uses 8 robots, 400 ticks and 10 scheduled failures. The replay uses seed 1; the comparison uses seeds 1 through 5 for both policies. These are scenario inputs, not performance results.

In the dashboard:

1. Choose local repair or global replanning in **Compare a run** to inspect a recording.
2. Press **Watch aisle blockage** to play the recorded ticks around the first blocked aisle in the run, with the nearest moving robot selected and its recent recorded cells drawn as a trail. The excerpt stops when the aisle is recorded open again. With reduced motion it shows the first blocked frame instead.
3. Press **Play**, change playback speed, scrub to a tick, zoom or fit the warehouse stage (`100%`, `150%`, `200%`), or use keyboard shortcuts (`Space` play/pause, `Left`/`Right` step, `Home`/`End` jump).
4. Click any robot on the grid, pick one in **Inspect robot**, or open the **Robot table** to inspect recorded status, cell coordinates, and goal without relying on the canvas.
5. Click markers on the multi-lane failure timeline or rows in **Failure schedule** to jump to disruptions as they transition from `Scheduled` to `Active` to `Ended`.
6. Share or bookmark a recorded view via URL query parameters (`?run=<id>&tick=<n>&speed=<1|4|16>`).
7. Compare simulated counters and measured execution time in the planner comparison table.

## Verification & Reproducibility

```sh
npm ci
npm run dev
npm run format:check
npm run typecheck
npm test
npm run build
```

`npm run dev` alone shows the empty state until native data is generated. In the devcontainer or Linux CI, `./verify --fast` also runs documentation/hygiene checks, builds C++ with CMake and runs CTest. C++ tests fetch pinned GoogleTest from GitHub. [Environment details](environment.md) and [current verification evidence](../PROGRESS.md) describe the toolchain requirements and remaining gaps.

```sh
python scripts/guard.py docs
python scripts/guard.py hygiene
```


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

## Hosted site

```sh
cd site
npm ci
cp .env.example .env.local
npm run dev
```

`DATABASE_URL` can be left empty to use an embedded PGlite database. Variables are listed in [`site/.env.example`](../site/.env.example). Checks: `npm run lint`, `npm run types`, `npm test`, `npm run build`, `npm run e2e`.
