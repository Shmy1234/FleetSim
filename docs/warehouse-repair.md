# Warehouse repair after failed searches

## What changed

A failed search holds its robot at its start. The old planner could have already promised that cell to another robot. In the two-row regression, a robot travelling from (0,0) to (2,0) must take four steps around a stranded robot at (1,0). The old planner returned the two-step route straight through it.

The planner now checks retained routes against earlier reservations, including reverse edges and future use of an endpoint. After priority planning, it follows every path that visits a parked start. Clearing one of those paths can strand another robot, so the planner repeats until no retained path enters a parked cell. Each path can be cleared once in this pass. It rebuilds reservations and tries each affected route once in wait-priority and ID order. Pending starts stay blocked until their turn. Retries spend only the remaining per-robot budget. Other plans survive. This assumes distinct starts, as required by the scenario reader.

The engine reports unresolved active robot IDs. A bounded failure does not prove the instance impossible. A parked robot counts toward completion only at its assigned goal. The unchanged independent checker evaluates the whole fleet through the last returned step.

## Search tradeoffs

The search groups consecutive free ticks at each cell into safe intervals. An earlier arrival can wait until any later arrival in the same interval. The queue can reopen an interval for an earlier arrival. Each transition checks the reverse edge, and reconstruction restores every wait. Final settlement still requires freedom from all later visits. A four-cell regression waits out 30 reserved ticks within four expansions.

When the grid contains more cells than the expansion budget, the search uses elapsed time plus ten times the static distance to goal. Otherwise the weight is one. The higher weight favors reaching the goal within budget and can produce longer routes. We chose it during development on these inputs, including the large prefix. These measurements are in-sample. The planner remains incomplete. An expansion now processes an interval and may examine many ticks, so expansion counts across versions measure different work.

## Matched observations

The [original observations](results/warehouse.jsonl) and [protocol](warehouse.md) remain unchanged. The [rerun](results/warehouse-19.jsonl) contains the same 45 standard rows and five separate control rows. We checked the map, random file, prefix size, planner, closure, time limit and control label of every pair. These are single runs on a shared Windows host on 21 December 2026. Planner time and process wall time are measured separately. Scheduling, process startup and input transfer can dominate short solves.

FleetSim went from 21 conflicting standard plans with 5,035 vertex conflicts to nine solutions and 12 incomplete plans. All 21 returned plans passed collision checks. Neither version showed swaps or fleet-wide stalls. Each had four timeouts and two unavailable repairs at 1,000 agents. No completion, collision or makespan measurement is inferred from missing output.

### Standard completion

Entries give agents at their goal in the final frame. The first three columns of outcomes are FleetSim. Only a full, valid finish has a makespan. Local repair uses the clean plan, so the 250- and 500-agent local rows are diagnostic.

| Map / file | Agents | Clean | Local closed | Global closed | PIBT clean | PIBT closed | FleetSim ticks, all three |
|---|---:|---:|---:|---:|---:|---:|---:|
| Small / 1 | 100 | 100 | 100 | 100 | 98 | 98 | 198 |
| Small / 2 | 100 | 100 | 100 | 100 | 99 | 98 | 200 |
| Small / 1 | 250 | 249 | 249 | 248 | 232 | 233 | - |
| Small / 2 | 250 | 249 | 249 | 249 | 246 | 240 | - |
| Small / 1 | 500 | 456 | 456 | 459 | timeout | timeout | - |
| Small / 2 | 500 | 433 | 433 | 437 | timeout | 456 | - |
| Small / 1 | 1,000 | timeout | unavailable | timeout | timeout | timeout | - |
| Small / 2 | 1,000 | timeout | unavailable | timeout | timeout | timeout | - |
| Large / 1 | 100 | 100 | 100 | 100 | 100 | 100 | 378 |

PIBT solved the large prefix twice in 378 ticks, matching the published baseline. It returned nine incomplete results and seven timeouts this time. Three 500-agent runs newly timed out, while small file 1 clean at 100 now returned 98 completions. The solver, seed and deadline stayed fixed. These runs do not establish a stable timing difference.

### Successful recovery cost

Each pair is local / global after closure. Selected counts reflect the policy request. Expansions include any additional searches needed to reconcile reservations. The JSONL records clean and unsuccessful costs as well.

| Prefix | Selected | Expansions | Planner ms | Process ms |
|---|---:|---:|---:|---:|
| Small / 1 | 2 / 100 | 346 / 10,311 | 37.68 / 102.27 | 1,223 / 1,434 |
| Small / 2 | 6 / 100 | 615 / 10,164 | 39.51 / 113.61 | 1,128 / 1,314 |
| Large / 1 | 4 / 100 | 818 / 21,638 | 80.96 / 411.63 | 371 / 716 |

Previously the large clean plan placed 88 robots, with three conflicts and 66,212 expansions. It now finishes all 100 in 21,638 expansions and 429.88 planner ms. The closure need not change the makespan. Some costs increased. The diagnostic local run on small file 1 at 500 rose from 407.50 to 497.53 planner ms, and clean global on file 2 rose from 6,263 to 7,133 ms.

### Separate short-trip control

All five shortest-trip rows still passed at 63 ticks. Local repair selected one robot, expanded seven states and took 8.66 planner ms versus 100 robots, 3,430 expansions and 217.92 ms globally. Global planner time was previously 205.62 ms. Closed PIBT took 617.10 planner ms. This control uses a different selection and closure and is excluded from the standard counts.

## Lifelong simulation

The [36 published runs](../site/data/runs/index.json) remain the historical replay set. The [new measurements](results/lifelong-19.jsonl) start with those 36 commands by ID, followed by the separate paired benchmark before and after the change. The grid completed 3,074 deliveries versus 2,390 over 14,400 ticks with 180 failures. Of 36 runs, 23 improved, eight tied and five lost one delivery each. Neither set recorded a collision or detected deadlock.

The five-seed benchmark uses eight robots, 400 ticks and ten failures per run. Each cell compares old and new totals except for mean measured wall time. Both policies waited more and selected more robots. Local repair lost two deliveries. All 20 runs recorded zero collisions and zero detected deadlocks.

| Policy | Deliveries | Wait ticks | Robots selected | Expansions | Mean wall ms |
|---|---:|---:|---:|---:|---:|
| Local | 477 to 475 | 1,330 to 1,596 | 2,881 to 3,143 | 121,365 to 34,082 | 91.51 to 40.38 |
| Global | 470 to 476 | 1,517 to 1,562 | 4,049 to 4,233 | 91,049 to 37,375 | 75.10 to 43.10 |

## Reproduction

Use the [pinned inputs and toolchain](warehouse.md#reproduce). In a separate Release tree run the following commands. For the historical benchmark use the same benchmark command at ebfe3bc. For the grid run each command in the published index with the new CLI on PATH.

```sh
cmake -S . -B artifacts/release19 -G Ninja -DCMAKE_BUILD_TYPE=Release -DFLEETSIM_BUILD_TESTS=OFF
cmake --build artifacts/release19 -j 3
python tools/test_warehouse.py artifacts/release19/fleetsim_mapf.exe
python tools/warehouse_bench.py artifacts/release19/fleetsim_mapf.exe > artifacts/mapf/rerun19.jsonl
artifacts/release19/fleetsim_bench.exe --robots 8 --ticks 400 --failures 10 --seeds 5
```
