# PROGRESS

## Current state

`work/release-readiness` covers the approved release: web with 3D simulation, seeded blocked aisles replayed, and collision-free replanning verified. The 3D view, real engine fault injection and the browser-side audit are done. Local Windows packaging is verified. Online hosting is outside this local release.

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

## Local distribution verification

- In a VS developer shell, `python tools/release.py` built the Release CLI and published `artifacts/release/FleetSim-win32.zip` and its SHA-256. MSVC static runtime, dumpbin lists only KERNEL32.dll. Node 22+ is external.
- `python tools/smoke.py artifacts/release/FleetSim-win32.zip` launches a fresh extraction with a space in its path. Seed 4, (0,7), ticks 40 through 139, both planners each returned 401 frames with replanning, zero vertex conflicts, swaps, blocked occupancy or reported deadlocks. CTest separately covers persistent wait cycles and reset after interruption. These checks do not guarantee recovery for arbitrary scenarios.
- Packaged jsdom checks exercise focus, Space delegation, camera action, Plan, stepping, form key isolation and shelf alert. Canvas drawing is stubbed. HTTP checks include invalid host/origin, malformed and oversized requests, shelf rejection and missing engine.
- Protected workflow change adds Linux packaging and artifact upload after verification. Existing guard and evidence upload retained. Hosted CI, manual assistive technology testing and deployment were not performed.

## Packaged browser release pass

- Tested the extracted Windows ZIP in Chromium at 320 px. Tab reached Skip to simulation, Enter focused the main section and ArrowRight advanced one tick. Enter submitted the live global seed 1 run for (0,7). The banner now reports ticks 40 through 139 with a readable separator.
- Simulated unavailable canvas and reduced motion via browser API overrides. Plan became the pressed view and 3D was disabled. Space on Show aisle blockage jumped to a paused blocked frame. OS preference integration and manual screen-reader review remain open.
- Fixed grid and Plan toolbar overflow. In the final rebuilt ZIP, document scroll width matched the available 305 px in both views. Both planners passed the 401-frame archive smoke check. Added regression assertions for inclusive tick ranges and fallback selection.

## Release verification at 149f5ae

- Windows serial `./verify --full` passed on a clean checkout with the PR's protected-change approval against origin/main. Evidence in `artifacts/verify/20261212T220122Z` includes 128 web tests across 18 files, 90 native tests, formatting, type checking and all four guards. No lint script is configured.
- [Ubuntu PR run 49031026342](https://github.com/Shmy1234/FleetSim/actions/runs/49031026342) passed. Downloaded verify-evidence reports the same 128 web and 90 native passes on the PR merge commit 845e53a.
- Both ZIPs matched their SHA-256 sidecars. Windows d2ef3a7e627f186ff3db6717f2e01b9c0b90cea60f48f68aed5db3940e7b1e02 passed locally. The downloaded FleetSim-linux ZIP f48d9ff1c1c7c60327f799e74899e4f222e032f9a49976791977c4bd79f36497 passed under WSL Ubuntu 24.04 with CI's Node 26.13.1. Each archive passed the packaged replay and HTTP smoke checks and both planners produced 401 frames with replanning, no collisions and zero final deadlocks in the tested scenario.
- Open work includes manual screen-reader review, OS-level reduced-motion testing and verification of an online engine host. Engine checks used loopback only. No deployment was performed.


## 2026-12-12: targeted design fixes

- Aligned `web/src/styles.css` to the `fleetsim` palette in `PALETTES.json` (`--text-secondary: #57665a` alongside `#e7e9df` canvas, `#f6f7f1` surface, `#202a24` ink, `#365a41` accent, `#c1c9bc` divider).
- Replaced all 10 uppercase letter-spaced micro-label rules across `web/src/styles.css` and `web/src/dashboard.css` (`Warehouse replay`, `Event inspector`, `Replay metrics`, `Replay audit`, `Failure schedule`, chips, table headers, and detail labels) with sentence-case body typography.
- Regenerated `docs/images/` screenshots at 1440x900 and 390x844.
- Verified with `npm test` (128 passed, 0 failed across 18 files), `npm run build` (`vite build`), and `GUARD_BASE=origin/main python scripts/guard.py`.
