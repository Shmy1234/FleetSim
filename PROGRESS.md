# FleetSim progress

## 21 December 2026

- Issue #23 splits missing arguments and valid report generation into independent CLI tests. The unchanged fast check timed out at 7,075 ms in the combined case. The five-second deadline, real child processes, fixtures and assertions are unchanged.
- [Windows CLI measurements](docs/cli-test-timing.md) include a 5,233 ms timeout after the initial split. Grouping the four real CLI cases in one file prevents overlapping report and demo launches. After separating flag and file-reader checks, all 132 tests passed twice on Node 24.0.0 and once on 26.13.1. The second Node 26 suite timed out on demo help at 10,542 ms. The clean full gate also timed out on report usage at 6,833 ms.
- Issue #23 now runs the four CLI tests after the Node and jsdom projects finish. Two complete suites per clean install on Node 24.0.0 and 26.13.1 each passed the same 132 unique tests. CLI cases took 165 to 1,787 ms. TypeScript and the production build passed. External load can still delay a process.

- Issue #21 on `fix/21-jsdom-audit` updates the visualizer test environment from jsdom 25.0.1 and parse5 7.3.0 to jsdom 28.1.0 and parse5 8.1.1. Production dependencies are unchanged.
- After `npm ci`, `npm audit --include=dev` fell from two high findings to zero. `npm audit --omit=dev` stayed at zero. `npm run build` passed on Node 26.13.1.
- Vitest 5.1.2 passed all 128 tests on Node 22.12.0 and 24.0.0 with three workers. The schedule test matches the full accessible name returned by jsdom 28, which joins the tick range and hidden text without a space.

- Issue #19 on `fix/19-parked-conflicts` repairs earlier routes invalidated by parking, reports unresolved goals and searches safe intervals. Retries share the original search budget.
- [Matched warehouse results](docs/warehouse-repair.md) include all 45 standard and five control rows. All three 100-agent prefixes passed clean and closed with both repair policies. Larger prefixes remain incomplete or timed out. The [baseline](docs/warehouse.md) is unchanged.
- The 36 lifelong simulations completed 3,074 deliveries with zero collisions or detected deadlocks. Both policies waited more in the five-seed benchmark. Keep the published replay set distinct from the rerun.
- Run `./verify --fast` before commits and `./verify --full` before a PR. The offline CTest contract needs Python 3.11+. Benchmark downloads and NumPy stay outside the normal gate.
