# FleetSim environment

## Toolchains

The reference environment is the included devcontainer or a GitHub Codespace. Native builds require CMake 3.20+ and a C++20 compiler; web tooling requires Node.js 22+ and npm. Python 3.11+ is needed for the repository documentation and hygiene guard. Native tests download pinned GoogleTest, so the first test configure requires Git and network access.

The current finish-run machine provides Node.js and Git Bash, but no Python, CMake, CTest or C++ compiler on PATH. Do not interpret successful web tests as native verification.

## Demo

Run `node tools/demo.mjs` from the repository root. The same command works on Windows, Linux and macOS when their native toolchains are available. On Windows, start in a compiler developer shell. `demo.ps1` no longer requires Bash; `demo.sh` forwards to the shared runner.

The runner uses a separate Release build directory, `build/demo/`, with native tests disabled. It supports single-configuration and Release subdirectory executable layouts. It generates traces for local repair and global replanning using seed 1, then benchmarks both policies on seeds 1 through 5. The fixed simulated scenario has 8 robots, 400 ticks and 10 scheduled failures.

Native runs finish before data is published. Temporary outputs go to `artifacts/demo-*`; the replay library goes to `web/public/data/`. Both directories are ignored by Git. A native failure stops generation without replacing the published library. Missing web dependencies are installed with `npm ci` before the server opens on loopback. `--no-serve` skips web installation and serving.

For web-only development, run `npm ci` then `npm run dev`. Without generated native data, the dashboard shows instructions in an empty state. A slow or failed optional benchmark does not block trace playback.

## Configuration

Native scenario settings are explicit CLI arguments: `--planner`, `--robots`, `--ticks`, `--seed`, `--failures`, `--interval`, `--seeds` and `--trace`. See `include/fleetsim/cli.hpp` and `src/cli.cpp` for accepted ranges. Demo defaults are fixed in `tools/demo.mjs`; there are no demo environment overrides.

`.env.example` contains the repository's planning-stage `APP_ENV`, `LOG_LEVEL` and `RANDOM_SEED` placeholders. The current CLI and browser do not load or require those variables. Pass the seed through `--seed` rather than assuming an environment variable controls it. Keep real `.env` files untracked.

## Verification

Run `./verify --fast` in the devcontainer. Windows shells can use `bash ./verify --fast` when Git Bash and the native toolchains are on PATH. Running the extensionless shell script directly in PowerShell is not supported.

Web checks can run independently with `npm run format:check`, `npm run typecheck`, `npm test` and `npm run build`. There is no ESLint script configured yet. The web test environment replaces the canvas context with a null context: component and data-flow tests do not verify canvas pixels. Browser screenshots, responsive layout and accessibility audits need a browser-enabled environment.
