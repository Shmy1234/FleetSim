# Video notes

## Demo command

From the repository root, in a shell with CMake 3.20+, a C++20 compiler and Node.js 22+ (on Windows, a Visual Studio developer shell):

```sh
node tools/demo.mjs
```

It builds the native engine, writes both planner traces and the five-seed paired benchmark to `web/public/data/`, and opens the dashboard. `./demo.sh` and `./demo.ps1` run the same pipeline. To print the results table used below, run `node tools/report.mjs web/public/data/bench.json`.

## Click path at 1440 px

1. Open the dashboard. The header reads **Local repair** or **Global replanning** with `Recorded simulation · seed 1 · 16 × 11 cells · 8 robots`.
2. In **Compare a run**, choose **Local repair · seed 1**.
3. Press **Watch aisle blockage**. The replay plays ticks 64 to 89 of the recorded trace: aisle cell 0, 7 is open, is first recorded blocked at tick 69 and reopens at tick 89. The nearest moving robot is selected and its recent recorded cells show as a trail. The caption under the button follows the aisle state.
4. Point at the **Failure schedule**: the seeded row is **Active** for steps 68 through 87. The map shows pre-step frames, so the cell is blocked in frames 69 through 88. **Replay metrics** shows collisions from the independent checker.
5. Press **Step forward** a few times to show that the state changes one recorded tick at a time.
6. Scroll to **Planner comparison: local repair vs global replanning** and read the numbers below.
7. Optional: switch to **Global replanning · seed 1** to show the same seed under the other policy.

## Packaged injection walkthrough

Select Global replanning, seed 1. Run the engine for cell (0,7), start 40 and duration 100. Confirm **New simulation** and **Injected simulation**. Choose the schedule row starting at 40, distinct from the seeded row at 68 for the same cell. Point out the open cell in frame 40, then advance one step. Steps 40 through 139 produce blocked frames 41 through 140. The inspector shows **Ended** at 140 with the last blocked frame still visible. Advance to 141 to show the open cell. Choose **Back to recorded run** and check the recorded label. The historical video and benchmark below describe earlier runs.

## Numbers to say on camera

Source for all five: `web/public/data/bench.json` from `fleetsim_bench`, summarised by `tools/report.mjs` and shown in the dashboard comparison table. Scenario: 8 robots, 400 ticks, 10 scheduled failures, seeds 1 to 5 per planner.

| Say                                                   | Value                                                                      | Label                                                                 |
| ----------------------------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Collisions and deadlocks across all 10 runs           | 0 and 0                                                                    | simulated, counted by the independent checker and wait-cycle detector |
| Robots replanned, local vs global                     | 576.2 +/- 123.5 vs 809.8 +/- 144.9; local lower on all 5 seeds             | simulated                                                             |
| Search expansions, local vs global                    | 24,273 vs 18,210 mean; local higher on 4 of 5 seeds                        | simulated                                                             |
| Tasks completed out of 100 generated, local vs global | 95.4 +/- 1.9 vs 94.0 +/- 4.6                                               | simulated                                                             |
| Wall time per 400-tick run, local vs global           | 91.2 +/- 35.1 ms vs 72.7 +/- 24.8 ms on an AMD Ryzen 7 5825U, MSVC Release | measured, varies between runs                                         |

Say alongside them: five seeds on one map do not establish a planner advantage, and nothing here measures physical robots.

## Design idea to highlight

The browser never simulates anything. The C++ engine records every tick, an independent checker validates the trace for vertex and edge collisions, and the dashboard only replays recorded frames. The blockage walkthrough therefore cuts between recorded cells with no interpolation, and it draws no planned detour because the trace contains no plans.
