# PROGRESS

## Current state

`work/release-readiness`: toward the approved release (web with 3D simulation, replay seeded blocked aisles, verify collision-free replanning). The replay now audits the recorded trace in the browser, independent of the C++ engine.

## Changes

- `web/src/traceAudit.ts` checks every recorded tick for shared cells, swaps, moves longer than one cell, wall cells and entry into a cell blocked that tick. It also counts blocked ticks and replans during them.
- The inspector has a "Replay audit" section, labeled simulated grid trace, listing up to five violations with tick, robots and cell.
- Upstream audit: [docs/upstream-audit.md](docs/upstream-audit.md). ggo_public used as a benchmark idea only (no license). MuJoCo deferred.

## Verification

- 101 Vitest tests pass (9 new), `tsc --noEmit` clean, Prettier clean.
- Native build (MSVC, Ninja, `-j 1`) and 86 CTest cases pass.
- Simulated: `fleetsim_cli --robots 8 --ticks 400 --failures 10`, seeds 1 to 5, global and local planners. Audit found 0 violations in all 10 traces (401 ticks each, 20 to 102 blocked ticks, 41 to 249 replans during blockage). Engine collision counter also 0.

## Next gate

- 3D warehouse view with a CPU fallback (no new dependency approved yet; CSS 3D or a plain canvas projection would avoid one).
- Clean-install, packaging and online CPU run checks. Manual screen-reader walkthrough.
