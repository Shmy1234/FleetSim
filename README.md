# FleetSim | Warehouse failure recovery

What happens when a robot parks in another robot's path? FleetSim compares targeted route repair with fleet-wide replanning. A seeded C++20 engine simulates breakdowns, slowdowns and blocked aisles. The React replay lets you inspect each tick, inject a closure and audit the resulting movements.

## Run locally

Extract the entire platform ZIP, run `node start.mjs` with Node 22+ and open the printed loopback URL. Choose **Plan**, then try **Run engine with blocked aisle** at (0,7) for 100 ticks starting at 40. Steps 40 through 139 appear as blocked map frames 41 through 140. Compare the failure schedule and replay audit, then choose **Back to recorded run**. [Keyboard controls and recovery](docs/distribution.md)

From source, use Node 22+, Python 3.11+, CMake 3.20+ and a C++20 developer shell. Run `npm ci` then `node tools/demo.mjs` for the dashboard or `python tools/release.py` for a tested local ZIP. [Contributor commands](docs/contributing.md) | [Windows package checks](docs/replay-check.md)

## Does local repair help?

Five paired seeds, eight robots, 400 ticks and ten scheduled failures per run. These are **simulated totals per policy** across seeds 1 through 5.

| Planner version | Local wait ticks | Global wait ticks | Local deliveries | Global deliveries |
|---|---:|---:|---:|---:|
| Historical | 1,330 | 1,517 | 477 | 470 |
| Revised | 1,596 | 1,562 | 475 | 476 |

The wait advantage reversed. Local repair now waits 34 more robot ticks and delivers one fewer task, even though it selects fewer robots for replanning. [Paired results and costs](docs/warehouse-repair.md#lifelong-simulation)

**Separate 36-run grid.** The revised planner completed 3,074 deliveries versus 2,390 in the [historical recordings](site/data/runs/index.json). Five runs lost one delivery each. Neither set recorded collisions or detected deadlocks across 14,400 ticks per set. The [hosted app source](site), [walkthrough](docs/media/walkthrough.mp4) and [screenshots](docs/images/dashboard-dark.png) preserve earlier work. A new ZIP regenerates its two recordings and benchmark.

## Static warehouse routing

FleetSim solved three distinct 100-agent prefixes on Moving AI warehouses. Small files 1 and 2 took 198 and 200 ticks, and large file 1 took 378, each clean and with either closure policy. On matched inputs [PIBT](docs/warehouse.md) finished the large prefix in 378 ticks clean and closed and left the small prefixes incomplete. At 250 and 500 agents FleetSim returned incomplete plans. At 1,000 both solvers timed out and local repair lacked a starting plan. [All outcomes and separate short-trip control](docs/warehouse-repair.md)

PIBT uses priority inheritance and backtracking to choose moves from scratch. FleetSim reserves whole routes in priority order, reuses unaffected routes and retries routes invalidated by parked robots. Its [safe-interval search](src/path_search.cpp) groups free arrival times as in Phillips and Likhachev's SIPP, with a per-robot budget and a distance weight tuned on these large inputs.

These are in-sample grid experiments. Bounded search can miss solutions, timing depends on the host, and the simulation omits physics and sensors. No physical fleet or accessibility conformance has been validated.
