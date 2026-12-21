# Warehouse routing under a blocked aisle

## Measured on 21 December 2026

FleetSim produced **zero valid solutions on the nine standard start/goal prefixes**, with or without the closure. PIBT solved one prefix under both conditions. Neither planner solved a 1,000-agent trial within ten seconds. The small warehouse's 100-agent failures already rule out a scaling claim.

The [50 observations](results/warehouse.jsonl) include 45 standard rows and five separate control rows. The 45 standard rows comprise 21 conflicting plans, 11 incomplete plans, nine timeouts, two unavailable repairs and two solutions. No completed check found an edge swap or a fleet-wide stall. Missing measurements stay unknown.

### Standard random prefixes

Each entry below shows agents at their assigned goal in the final frame after the closure. Numbers in parentheses count vertex conflicts. **Any conflict invalidates the whole plan**, even if many robots reached their goals. A dash indicates no initial routes to repair.

| Map / random file | Agents | Local | Global | PIBT |
|---|---:|---:|---:|---:|
| 161x63 / 1 | 100 | 88 (7) | 90 (6) | 98 (0) |
| 161x63 / 2 | 100 | 87 (16) | 87 (17) | 98 (0) |
| 161x63 / 1 | 250 | 184 (120) | 185 (121) | 233 (0) |
| 161x63 / 2 | 250 | 181 (156) | 183 (169) | 240 (0) |
| 161x63 / 1 | 500 | 281 (627) | 295 (606) | 454 (0) |
| 161x63 / 2 | 500 | 282 (755) | 294 (756) | 456 (0) |
| 161x63 / 1 and 2 | 1,000 each | - | timeout | timeout |
| 340x164 / 1 | 100 | 88 (3) | 88 (3) | **100 (0)** |

On the large map PIBT's makespan was 378 ticks in both conditions, with 9,876 and 9,447 ms process wall time. Its clean 100-agent small-map file 1 timed out. The remaining eight timeouts were the clean and closed global and PIBT attempts at 1,000 agents.

FleetSim's initial prioritized searches returned conflicts on seven prefixes. A failed low-priority search can leave a parked robot on an earlier route. This adapter checks proposed routes directly, before the simulator's movement arbitration. Local repair of these candidates is labeled diagnostic. At 100 agents on small file 1, local repair selected two robots and used 307 expansions in 17.66 ms versus 55,637 in 522.03 ms globally. Both plans failed. These costs give no evidence of faster successful recovery on standard prefixes.

### Separate short-trip control

After observing the standard failures, we added a lighter control. Sort all 1,000 rows of the large random file 1 stably by the supplied distance column and take the first 100. This deliberately changes the workload. Block (273,22) on the straight segment from (271,22) to (276,22).

All five control rows passed with makespan 63. Starting from the same valid clean plan, local repair selected one robot, expanded seven states and took 8.84 ms. Global replanning expanded 3,566 states in 205.62 ms. PIBT planned from scratch in 796.37 ms. These are single planner timings. The corresponding process times were 262, 864 and 1,793 ms. Do not generalize the control to the standard prefixes.

## Protocol

- Use the first N rows in file order, zero-based (x,y), cardinal moves or wait, one simultaneous final configuration, no goal reassignment. Robots may leave a goal before final settlement. The file's octile cost is unused in the standard runs. Static makespan measures time to final simultaneous settlement. The README's lifelong simulation instead counts repeated deliveries within a tick budget.
- Use warehouse-10-20-10-2-1 random files 1 and 2 with permanent closures (80,31) and (79,31), respectively. Use warehouse-20-40-10-2-2 random file 1 with (170,70). Each closure occurs after initial planning and before movement. The same cell is removed for every planner and size in a pair. A closure need not alter a route.
- Compute FleetSim's shared initial plan once. Reuse candidate routes with the engine's Manhattan radius-two local policy. Replan globally from the identical starts using the global policy. Both call the existing prioritized space-time search with horizon 512 and max_expansions 4,000 per agent. The engine counts the pop that trips the cap. PIBT uses upstream seed 0 and a fresh solve for each condition. Its distance-table work has no equivalent expansion counter.
- Limit each child to ten wall seconds and 512 moves. Wall time includes startup, imports, transport and shutdown, excludes Python validation, and can exceed the deadline during cleanup. Planner time covers selection and planning or PIBT construction and run. Late output is discarded. A timeout never supplies completion or makespan. Missing initial output prevents local repair.
- The independent Python checker starts at the scenario coordinates, holds shorter paths at their final cell, verifies map and closure occupancy and legal transitions, and counts each colliding pair per tick. Only a legal, conflict-free simultaneous finish gets a makespan. The operational deadlock indicator (`stalls`) counts episodes of 20 consecutive unchanged unfinished fleet transitions. This detects whole-fleet standstill only. Partial wait cycles, livelock and true permanent deadlock cannot be inferred from these traces. No extrapolation beyond returned frames.
- One observation per configuration on a shared Windows host during development. Scheduling and implementation language affect timings. No variance or optimality claim. Raw JSONL preserves every outcome, with map and repair labels added to the first batch after collection.

## Reproduce

From the repository root in Git Bash with a developer toolchain, use Python 3.11.9, NumPy 2.2.6 and a Release build. Recorded on Windows build 26300, AMD Ryzen 7 5825U (16 logical processors), MSVC 19.44.35230 x64, Ninja. Use the executable without its .exe suffix on Linux.

```sh
cmake -S . -B artifacts/release17 -G Ninja -DCMAKE_BUILD_TYPE=Release -DFLEETSIM_BUILD_TESTS=OFF
cmake --build artifacts/release17 --target fleetsim_mapf -j 3
python -m pip install --target artifacts/mapf/lib --only-binary=:all: numpy==2.2.6
python tools/warehouse_sources.py
python tools/test_warehouse.py artifacts/release17/fleetsim_mapf.exe
python tools/warehouse_bench.py artifacts/release17/fleetsim_mapf.exe > artifacts/mapf/observations.jsonl
./verify --full
```

The separate Release tree builds only the measurement binary. Verification builds Debug with the entire suite including the offline warehouse contract. The [fetcher](../tools/warehouse_sources.py) pins archive and extracted input SHA-256 values and rechecks data on read. It downloads upstream code and data into ignored artifacts. Only NumPy is needed by the imported PIBT modules.

## Sources and usage

Contains information from the [Moving AI Lab MAPF benchmarks](https://movingai.com/benchmarks/mapf.html), made available under the [Open Data Commons Attribution License](https://opendatacommons.org/licenses/by/1-0/). [Warehouse downloads](https://movingai.com/benchmarks/mapf/index.html). Credit R. Stern et al., Multi-Agent Pathfinding: Definitions, Variants, and Benchmarks, SoCS 2019, pp. 151-158. The closures and short-trip selection are local modifications. The upstream page requests community results submissions. No external submission was made.

[Keisuke Okumura's pypibt](https://github.com/Kei18/pypibt/tree/a3c97f60413c6619a29a5022969896bc54877edc) version 0.1.0 declares MIT in its [project metadata](https://github.com/Kei18/pypibt/blob/a3c97f60413c6619a29a5022969896bc54877edc/pyproject.toml). The adapter calls its unmodified PIBT implementation with row/column coordinates. No third-party solver source or benchmark assets are redistributed.
