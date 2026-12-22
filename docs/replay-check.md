# Windows replay verification

Use an x64 VS 2022 developer shell with Git Bash, Ninja, Python 3.11+ and Node 22+. Keep the VS Installer directory on PATH and put /usr/bin first in Bash. For offline native tests point CMake at an already populated pinned GoogleTest source tree.

```sh
export CTEST_PARALLEL_LEVEL=3 GUARD_BASE=origin/main
cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Debug -DFETCHCONTENT_FULLY_DISCONNECTED=ON -DFETCHCONTENT_SOURCE_DIR_GOOGLETEST="$(cygpath -m "$PWD/build/_deps/googletest-src")"
npm ci
./verify --fast
python tools/release.py
python -B tools/smoke.py artifacts/release/FleetSim-win32.zip
node tools/report.mjs web/public/data/bench.json
./verify --full
```

Use a temporary directory outside the checkout. The [package check](../tools/smoke.py) extracts into a new folder with spaces and launches the extracted server there on an OS-assigned port at 127.0.0.1. It runs the following independent command in effect, with paths to the extracted executable and temporary output.

```sh
./fleetsim_cli.exe --planner global --robots 8 --ticks 400 --failures 10 --seed 1 --block 0,7,40,100 --trace "independent trace.json"
```

## Observations on Windows, issue #25

The [DOM harness](../tools/replay-smoke.mjs) loads the bundled production script via HTTP. It exercised camera focus and rotation, Plan, both arrows, Home, End, Space and input focus. Shelf (1,1) was rejected. With the executable renamed the form reported an unavailable engine and recorded playback still stepped. Restoring the executable and resubmitting (0,7) on the same server succeeded. The separate API checks include 503 then 200 and both policies at seed 4.

The schedule jumped to the active closure at tick 40, ending at 140 exclusive. At tick 400 the UI matched the separate global seed-1 CLI trace on 94 deliveries, zero collisions, zero detected deadlocks, 890 robots replanned and 8,190 expansions. Counting frames with any blocked cell and summing changes in cumulative replans on those frames reproduced the audit's 113 blocked frames and 204 replans over 401 frames. The audit reported no violations. Seeded closures also count.

The fresh ZIP's ten benchmark metric objects matched the revised rows in [the paired evidence](results/lifelong-19.jsonl) by policy and seed. Wall times vary. The 36-run comparison and static trials in [warehouse repair](warehouse-repair.md) are prior measurements. The harness uses jsdom with stubbed canvas drawing. It checks DOM state and native processes, leaving GPU rendering, physical keyboard operation and screen readers unverified.
