Status: draft, pending owner approval

# FleetSim v0.1 base: draft spec

## Problem
Warehouse robot fleets lose throughput to congestion, collisions, deadlocks and failures. Researchers and warehouse engineers need a deterministic simulation to test how a fleet coordinates and recovers when a robot breaks down, an aisle is blocked or a robot slows.

## Users and workflow
A researcher loads a generated warehouse map, picks a planner, starts a continuous seeded stream of pick-and-drop tasks, injects failures from a seeded schedule and reads throughput, collision, deadlock and replanning metrics. The base version runs from a command line; the browser view is a later milestone.

## Scope
- Required core (this base version): grid map, seeded task stream, seeded failure schedule, prioritized planning, failure-aware local repair, independent collision checker, deadlock detector, metrics, command-line runner.
- First release (next): rolling-horizon CBS, WASM build, browser visualization with failure-injection controls, recovery-time metric.
- Later: optional extensions listed in `docs/context.md`.

## Non-goals
- Physics, perception or sensor simulation; the robots are grid agents, not full-physics robots.
- Hardware rendering or any physical robot demonstration.
- Any claim of robot count or frame rate before measurement.

## Functional requirements
1. A map is a rectangular grid of free and wall cells, parsed from text or generated as a warehouse fixture; invalid text is rejected.
2. A task stream produces pick-and-drop tasks at a fixed interval with locations drawn from a seeded generator.
3. A failure schedule contains robot breakdowns, blocked aisle cells and slowed robots with start tick and duration, generated from a seed.
4. Each idle robot is assigned the nearest queued task; it travels to the pickup, then the dropoff, then returns home.
5. The prioritized planner produces space-time paths that avoid walls, blocked cells and reserved cells.
6. On a disruption, the global policy replans every robot and the local-repair policy replans only robots near the affected cells or stalled.
7. The simulation never moves two robots into one cell or swaps two robots across an edge; an independent checker counts violations.
8. A wait-for cycle among robots that persists for a configured window is reported as a deadlock within that window and triggers repair.
9. Metrics report ticks, tasks generated and completed, collisions, deadlocks, failures applied, replan events, robots replanned, search expansions and robot wait ticks.
10. The command-line runner prints the metrics as JSON and exits non-zero if any collision occurred.

## Nonfunctional requirements
- Deterministic: the same map, seeds, configuration and failure schedule give identical metrics on one build.
- Runs on a CPU within 2 vCPUs and 4 GB RAM; no dependencies beyond the C++20 standard library and GoogleTest for tests.
- No ambient time or global randomness in core logic.

## Success criteria
No acceptance tests exist yet; the owner writes them after approving this spec. Proposed names: `acceptance_no_collisions_under_failures`, `acceptance_same_seed_same_metrics`, `acceptance_deadlock_reported_within_window`, `acceptance_local_repair_replans_fewer_robots_than_global`.

## Research hypothesis and evaluation protocol
Hypothesis: local repair replans fewer robots and uses fewer search expansions than global replanning at comparable throughput. Baseline: global prioritized replanning. Metrics: tasks completed, robots replanned, search expansions. Protocol: the same map, task seed and failure schedule for both planners, repeated over multiple seeds; results labeled simulated and never compared with physical fleets. Not yet measured.

## Testing decisions
- Seams: the command-line runner (end to end), the simulation step API, the planner and path search, the checker and detector as pure functions.
- Good tests build small fixed grids and assert exact paths, positions and counts.
- Prior art: MAPF benchmark conventions for vertex and edge conflicts.

## Open questions
- Which warehouse maps and failure mixes define the first benchmark?
- Which online environment hosts the WASM demo?
- How should recovery time be defined (first completed task after a failure, or return to pre-failure throughput)?
- Should rolling-horizon CBS replace or complement prioritized planning?
