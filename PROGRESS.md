# FleetSim progress

## Site benchmark text, 25 December 2026

- The home and overview pages quoted 266 versus 303.4 wait ticks without saying the figures came from the original planner. They now add the revised result, 319.2 versus 312.4, which reverses the comparison. Both pairs are five-run means of the [published totals](docs/warehouse-repair.md#lifelong-simulation). The 36 recordings and the walkthrough still show the original planner.

## Issue #27, replay selection and package checks

- Untouched fast passed at 782ebe0 with 134 Vitest and 99 CTest cases. Two new tests failed before the fix. After Back, the held step-44 success replaced the recording and the held 503 posted a stale alert. Back now resets the injector session. Changing recordings also replaces the form.
- [Package verification](docs/replay-check.md) covers the Windows ZIP, headless Chromium, native trace parity, controlled response delay and forced cleanup. ZIP SHA-256 `0be1bbca6f090121e05aa1be3bab75dba0ada5b322686274d9784c1979ee3694` matched its sidecar.
- The banner spans the grid. The inspector distinguishes the scheduled steps from the cell state in the pre-step frame. The native planner, historical recordings, benchmark evidence and media are unchanged.

## Issue #25, Windows replay

- From synchronized main e98231f, unchanged fast passed at 20261222T025851Z. Two new tests failed before their fixes. Selecting another recording kept the injected trace, and an outstanding request could repopulate it after unmount. Both paths now leave the selected recording visible.
- [Reproduction and scope](docs/replay-check.md) cover the x64 VS 2022 setup, offline native tests, local archive build and a second extraction of the final ZIP. SHA-256 `4a97f1b6f58f53414bafb3d13697b8b0de7db34ed8a2de2f3c103c029227193a` matched its sidecar. The browser harness and a separate CLI invocation agreed on global seed 1 with an added closure. Missing-engine recovery passed.
- Fresh paired totals were 1,596 / 1,562 wait ticks and 475 / 476 deliveries (local / global). The original 36 recordings, prior grid rerun, static trials and media remain unchanged. No physical browser or GPU checks.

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
