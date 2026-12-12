# Upstream audit

Audited 2026-12-12 from cached metadata in `../.plans/build/upstream/` and source read at the pinned SHA. No code copied.

| Upstream | SHA | License | Activity | Decision |
| --- | --- | --- | --- | --- |
| lunjohnzhang/ggo_public | d8de695 | none declared | last push 2026-03-10 | Benchmark idea only, no code reuse |
| google-deepmind/mujoco | f9805b2 | Apache-2.0 | pushed 2026-12-12 | Defer |

## ggo_public (RHCR)
- Source read: `RHCR/src/BasicSystem.cpp` `check_collisions` (pairwise vertex and swap check over timed paths, plus hold-endpoint check), `ReservationTable`, `PBS`, `WHCAStar`, `SIPP`, `KivaSystem` (warehouse map).
- Dependencies: C++, Boost, bundled nlohmann/json; Python for guidance-graph optimisation. CPU only.
- No license file, so no reuse. The vertex/swap invariant matches FleetSim's own `collision_checker`. FleetSim adds an independent check in the browser on the recorded trace (`web/src/traceAudit.ts`).
- Benchmark later: rolling-horizon PBS against FleetSim's prioritized planner on a Kiva-style map.

## MuJoCo
- Source read: `include/mujoco/mujoco.h` (`mj_loadXML`, `mj_step`).
- C library with CPU path, no GPU needed. Optional physics extension only; grid results must not be described as physics. Deferred until the grid release ships.

## Contracts and invariants for the release
- A recorded trace passes the audit when no two robots share a cell in a tick, no pair swaps cells, no robot moves more than one cell, enters a cell blocked in that tick, or stands on a wall.
- A robot already in a cell when it becomes blocked is not a violation.
- Replans during blockage are deltas of the cumulative `replanned` counter.

## Test plan
- Unit: `web/src/traceAudit.test.ts` covers clean detour and each violation kind. `TraceAuditPanel.test.tsx` covers clean and violation rendering.
- Engine: existing CTest suite.
- Release check: audit native traces for seeds 1 to 5 under both planners (see PROGRESS).
