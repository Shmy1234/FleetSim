# PROGRESS (rewrite each session; newest state only; under 60 lines)

## Current goal
v0.1 base version on branch `agent/v01-base`: draft spec plus the core C++ workflow, awaiting owner review.

## Done (written, NOT verified locally)
- `docs/spec.md` (Status: draft, pending owner approval) and `docs/architecture.md`.
- C++20 core library `fleetsim_core`: grid map and generated warehouse fixture, seeded task stream, seeded failure schedule (breakdown, blocked aisle, slowed robot), space-time reservation table and A*, prioritized planner, global and local-repair replan policies, conflict-free move resolution, independent collision checker, wait-for-cycle deadlock detector, simulation loop, JSON metrics.
- `fleetsim_cli`: runs the warehouse scenario and prints simulated metrics; exits 3 on any collision.
- GoogleTest suites in `tests/cpp/` (one per module) and a CTest end-to-end run of the CLI.

## Not verified
- No C++ compiler, CMake or Emscripten on the build machine: nothing has been compiled or run. CI on Linux is the first compile; expect a fix-up commit.
- `./verify --fast` locally: docs and hygiene ok; cmake-build and cmake-tests fail with "cmake: command not found". `guard.py diff` and `guard.py commits` ok against `main`.
- No metric value has been measured; every number the CLI prints is simulated and unmeasured so far.

## How to run (Linux, devcontainer or CI)
- `./verify --fast` builds with CMake and runs CTest.
- `build/fleetsim_cli --planner local --robots 6 --ticks 300 --seed 7 --failures 6`

## Next (max 5, ordered)
1. Get CI green on the PR (first compile), then owner reviews and approves the spec.
2. Owner writes acceptance tests (names proposed in the spec).
3. Rolling-horizon CBS planner and paired local-versus-global comparison over seeds.
4. Emscripten WASM build and the Vite + React canvas view with failure controls.
5. Recovery-time metric once its definition is decided.

## Decisions made
- Robots move only when the move is conflict-free (execution-time safety); the checker verifies independently.
- Randomness through `SeededRng` (Mersenne Twister, modulo draws) so runs do not depend on library distributions.
- CMake globs `src/*.cpp` and `tests/cpp/*.cpp`; `app/main.cpp` is the CLI entry point.

## Gotchas / do not
- `AGENTS.md` is protected: the code layout above still needs to be recorded there by the owner.
- `FLEETSIM_WERROR` is off until the first CI compile is clean.

## How to verify
`./verify --fast`

## Open questions for human
- Benchmark maps and failure mixes; WASM hosting; recovery-time definition; CBS versus prioritized planning.
