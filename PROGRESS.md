# PROGRESS

## Current state

v4 on `agent/v4-polish` adds a recorded aisle-blockage walkthrough to the replay and puts the native benchmark results in the README. Following the owner's video focus, the scope is the demo path, labeled results and notes for the walkthrough.

## Changes

- **Watch aisle blockage** plays ticks 64 to 89 of the recorded trace around the first blocked aisle. It selects the nearest moving robot and draws its recent recorded cells as a trail. The excerpt stops when the aisle is recorded open again. Under reduced motion it shows the first blocked frame as a still, and the regular Play control stays available. Choreography and rejected ideas: [motion sheet](docs/design/motion.md).
- The replay clock pauses when the stage leaves the viewport or the tab is hidden. Replay shortcuts respond only while the stage is visible.
- The README results table now holds the `tools/report.mjs` output for the five-seed native benchmark, labeled simulated or measured, with the build and machine for wall time. Simulated values reproduced exactly on a second run. Wall time varied between runs.
- [Video notes](docs/video-notes.md) give the demo command, click path, five labeled numbers with sources and the design idea to highlight.
- README captures were refreshed with the same filenames and capture settings.

## Verification

- `./verify --fast` passed in the Visual Studio Build Tools shell: Prettier, TypeScript, 92 Vitest tests, the native CMake build and 86 CTest cases.
- Playwright with installed Chrome and axe on the production build reported zero axe violations, console errors or horizontal overflow at 1440 px and 375 px in both themes, and at 320 px and 720 px. Reduced motion, viewport pause, the excerpt end frame, keyboard tab order, accessible names, theme switching, and the slow, error, empty and empty-trace states were also checked. Under forced colors, computed colors resolve to system colors. The dashboard comparison table matches `tools/report.mjs`.

## Pending

- Manual screen-reader walkthrough and owner acceptance of the simulation spec.
- Live WASM execution, interactive fault injection and planned-path inspection need more engine or trace work.
