# PROGRESS

## Current state

The v3 warehouse replay redesign is verified on `agent/v3-design`. The warehouse stage and failure schedule sit side by side on desktop. On mobile the transport sits directly below the grid. Steel-slate and warm-paper themes share semantic tokens. Both themes follow system preference until a user selects a theme.

## Changes

- Added fit and zoom controls, keyboard panning, robot selection, a robot inspector and a keyboard-operable robot table. Grid positions, goals and blocked cells come from native traces.
- Grouped failure markers in separate lanes. Replay controls include reset and pause playback in hidden tabs. The completion chart follows the playhead.
- Exposed independent collision-checker results next to replay counters. Retained separate simulated and measured labels in the paired-seed comparison.
- Added workspace navigation and methodology, updated loading and recovery states, and refreshed the README captures with a recorded blockage.
- Fixed the robot-table disclosure so Space opens it without playing the replay.

## Verification

- `./verify --fast` and `./verify --full` passed in the Visual Studio Build Tools environment. Prettier and TypeScript passed, as did 87 Vitest tests and 86 native CTest cases.
- `npm run build` passed. The production build had zero axe violations, browser errors or horizontal overflow in Chrome at 1440 px and 375 px in both themes. Additional checks covered 320 px dark and 768 px light, keyboard, reduced motion, and loading, empty and retryable error states. See the [verification record](docs/design/v3-verification.md).

## Pending

- Manual screen-reader walkthrough and owner acceptance of the simulation spec.
- Live WASM execution, interactive fault injection and reservation or planned-path inspection require additional engine or trace work.
