# FleetSim progress

## 21 December 2026

- Issue #19 on `fix/19-parked-conflicts` repairs earlier routes invalidated by parking, reports unresolved goals and searches safe intervals. Retries share the original search budget.
- [Matched warehouse results](docs/warehouse-repair.md) include all 45 standard and five control rows. All three 100-agent prefixes passed clean and closed with both repair policies. Larger prefixes remain incomplete or timed out. The [baseline](docs/warehouse.md) is unchanged.
- The 36 lifelong simulations completed 3,074 deliveries with zero collisions or detected deadlocks. Both policies waited more in the five-seed benchmark. Keep the published replay set distinct from the rerun.
- Run `./verify --fast` before commits and `./verify --full` before a PR. The offline CTest contract needs Python 3.11+. Benchmark downloads and NumPy stay outside the normal gate.
