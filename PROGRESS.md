# PROGRESS

## Current state

`work/release-readiness` covers the approved release: web with 3D simulation, seeded blocked aisles replayed, and collision-free replanning verified. The 3D view, real engine fault injection and the browser-side audit are done. Packaging and online hosting are still to do.

## Changes

- **Replay audit** (`web/src/traceAudit.ts`, inspector "Replay audit"): checks every recorded tick for shared cells, swaps, moves longer than one cell, walls and entry into a cell blocked that tick. It does not use the engine's own counters.
- **3D warehouse** (`web/src/projection.ts`, `components/Warehouse3D.tsx`): a Canvas 2D projection with depth-sorted shelves, barriers and robots. It has rotate, tilt, zoom and reset buttons, drag to orbit, click to select a robot, and a live heading/tilt readout. 3D is the default view. The **Plan** toggle keeps the 2D grid, and the app falls back to it when no canvas context is available. No WebGL or new dependency, so it runs on CPU (checked in headless Chrome with `--disable-gpu`).
- **Fault injection**:
  - `fleetsim_cli --block X,Y,START,TICKS` (repeatable) adds blocked aisles to the seeded failures. Malformed values, wall cells and off-map cells exit 2 with a message.
  - `tools/simApi.mjs` adds `POST /api/run` to the Vite dev and preview servers. It runs the native engine for the fixed scenario: 8 robots, 400 ticks, 10 seeded failures, at most 4 blocks. It uses `execFile` without a shell, a 60 s timeout and a 4 KB body limit.
  - The "Inject a blocked aisle" form validates input, shows engine errors and replays the returned trace under a "simulated" banner with "Back to recorded run".
- Upstream audit: [docs/upstream-audit.md](docs/upstream-audit.md).

## Verification

- `./verify --fast` passed with the MSVC toolchain on PATH (run from the VS developer PowerShell via Git Bash): docs, hygiene, Prettier, TypeScript, 127 Vitest tests, CMake build (`CMAKE_BUILD_PARALLEL_LEVEL=1`) and 90 CTest cases.
- Simulated, native traces at seeds 1 to 5 with both planners: 0 audit violations in all 10.
- Live API on `vite preview`:
  - Local planner, seed 4, block (0,7) from tick 40 for 100 ticks: returned 200. The trace records the failure and keeps the cell blocked for 100 ticks. Audit: 401 ticks, 170 blocked ticks, 305 replans while blocked, 0 violations.
  - Wall cell (1,1): 400 "not an open warehouse cell". Bad planner: 400.

- Clean install (local clone of this branch into a temp dir, MSVC + Ninja, `-j 1`): `npm ci`, `vite build`, 127 Vitest, CMake configure/build, 90 CTest all passed. `fleetsim_cli --robots 8 --ticks 400 --failures 10 --seed 2 --block 0,7,40,100` reported 0 vertex and 0 edge collisions. Linux/CI clean install not run here.

## Next gate

- Packaging: CI artifact for the built web app and engine; Linux clean install in CI.
- Online CPU host for the engine API. Static hosting serves replay, 3D and audit; injection then reports that the API is unavailable.
- Manual screen-reader and keyboard walkthrough of the 3D controls and fault form. Refreshed screenshots.
- Tooling note: in plain Git Bash `./verify` fails its CMake steps because cmake is only on PATH inside the VS developer shell.
