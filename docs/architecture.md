# FleetSim architecture (v0.1 base, draft)

Status: draft, pending owner approval together with `docs/spec.md`.

## Layout

- `include/fleetsim/`: public headers. `src/`: implementations. `tests/cpp/`: GoogleTest suites, one per module.
- `CMakeLists.txt` builds the static library `fleetsim_core`, the executable `fleetsim_cli` and the test executable `fleetsim_tests`.

## Modules and dependency direction

Dependencies point downward only.

1. `types`: `Cell`, ids, ticks.
2. `grid_map`, `rng`: map parsing and the warehouse fixture; seeded generator wrapper.
3. `task_stream`, `failure`: seeded task and failure generators.
4. `reservation_table`, `path_search`: space-time reservations and A* over (cell, tick).
5. `fleet`, `prioritized_planner`, `replan_policy`: robot state, prioritized replanning, the global and local-repair policies.
6. `collision_checker`, `deadlock_detector`, `movement`: independent safety checks and conflict-free tick resolution.
7. `simulation`, `metrics`: orchestration of one tick and the counters.
8. `cli`, `main`: argument parsing, JSON output, exit code.

## Tick order

Inject failures, generate a task, assign tasks, replan (pending robots plus the policy selection for the disruption), resolve and apply moves, run the checker, observe deadlocks, update robot modes, record metrics.

## Decisions

- Robots only move along their plan when the move is conflict-free; otherwise they wait. Conflict freedom is therefore enforced at execution, and the checker verifies it independently.
- Time and randomness are injected: the tick counter is owned by the simulation and every random draw uses `SeededRng` (a Mersenne Twister with modulo selection, so draws do not depend on the standard library distribution implementation).
- Errors: parsing returns `std::optional`; no exceptions in core logic.
- Maps are generated fixtures; no external map data.

## Output and replay boundary

`fleetsim_cli` can write frame-by-frame trace JSON with `--trace`. `fleetsim_bench` runs local repair and global replanning with matching seeds, measuring elapsed wall time outside the deterministic core and embedding simulated counters in each result.

`tools/demo.mjs` configures a separate native Release build, runs both trace scenarios and the paired benchmark into a staging directory, then publishes the JSON library and manifest for the browser. The shell and PowerShell demo commands delegate to this runner. `tools/report.mjs` validates complete seed pairs and formats labeled Markdown summaries from benchmark JSON.

`web/src/data.ts` parses JSON at the browser boundary. `useSimulationData.ts` manages loading, cancellation on run changes, retries and optional benchmark failures. The playback reducer owns view position and speed; canvas, chart and metric components render the selected frame. The browser never calls native simulation code and cannot inject failures. Planner selection chooses a recorded run.
