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

## Windows package follow-up for issue #27

The smoke test now captures the POST response before looking for the resulting UI. It checks the status and reads the body, then compares the full JSON with the independent CLI trace. The 30-second harness limit and normal DOM waits remain in effect. A local diagnostic held the successful response until a concurrent default Testing Library lookup for Back timed out. Releasing that same response let the smoke check finish. This reproduces the premature wait without assuming why the original host was slow.

Terminating the server while a CLI child still runs can leave Windows holding the executable during temporary directory cleanup. The smoke launcher now closes its stdin pipe on every exit path. The server stops accepting requests, and Node stays alive until child processes and their callbacks finish. Python waits for exit before removing the extraction. A local failure probe put a gated executable in the extraction, disconnected the client with the child active and raised a deliberate exception. The gate released on stdin EOF, ran the native CLI and logged child close before server exit. The original exception survived and the directory was gone. Neither probe changes the shipped API.

### Headless Chromium procedure and measured results

Use a new extraction and run the independent command above. Open the packaged loopback URL in Chromium at 1440 by 900 and 390 by 900. The following checks used Chromium 161.0.8219.4 with external Playwright automation, outside the normal jsdom gate.

1. Rename the CLI, submit with Enter and confirm the unavailable message. Focus Rotate left and press Space. With the stage in view, step with Right and return with Home. Restore the CLI and resubmit in the same tab. The complete global seed-1 response equaled the independent JSON at both widths. The final five counters matched the values above.
2. Check the source in the heading and canvas accessible name in 3D and Plan. At 1440 the recorded and injected stages were both 1030 CSS pixels wide beside a 360-pixel inspector. At 390 the stage and inspector stacked at 390 pixels each without horizontal page overflow.
3. Choose the (0,7) row beginning at 40, since the seeded row also targets (0,7) at 68. Steps 40 through 139 were active. The pre-step map was open at 40, blocked at 41, 139 and 140, and open at 141. The schedule had ended at 140. The audit counts any blocked cell once per frame.
4. Hold the second response with start 44, activate Back with Enter and release the response. Repeat with a 503. Neither changed the recording or showed a stale alert. A fresh run succeeded after each case. Selecting local seed 1 restored the recorded local view.

The browser checks used automated keyboard events. Physical input devices, hardware GPU output and screen readers remain untested.
