# FleetSim v3 design spec

## Tasks and screens

The primary task is to follow a recorded warehouse disruption. Choose a seeded run, find an event in the failure schedule or timeline, then step through the grid and inspect a robot. Secondary tasks are inspecting robot and checker state, comparing paired planner results, and reproducing the runs from the methodology section.

| Screen or state | Functionality |
| --- | --- |
| Replay and failure schedule | Existing recorded runs, transport, URL state, completion chart, collision check and deadlock counts. The redesign groups the schedule and metrics alongside the warehouse at desktop widths. |
| Warehouse stage | New zoom, fit, scroll, canvas selection, robot inspector and keyboard-operable robot table. Cells, status and goals come from the recorded frame. |
| Planner comparison | Existing paired-seed summary. The run selector switches recorded runs and resets the playhead. The summary shows simulated counters and measured native wall time when available. |
| Methodology | Explains the engine, checker, seeding and result labels and gives the command to generate data locally. |
| Loading, empty and error | Loading reserves a workspace panel. An empty library explains data generation and offers a recheck. A failed request gives a reason and a retry. Benchmark errors leave a usable replay in place. |
| Future | Live execution, interactive fault injection, full planned paths and reservations, synchronized multi-grid playback, local trace import and resizable desktop panes require additional work or trace fields. |

## Layout decision

Three layouts were compared in Chrome on the same seeded replay. The equal-width console exposed more of the timeline at first glance, with smaller robot symbols and more unused space in the schedule. The full-width grid gave the robots the most room and pushed both the schedule and controls down. The chosen steel-slate stage kept the recorded event and a readable map in the same view. The schedule remains alongside the stage above 1024 CSS px. At intermediate and mobile widths it stacks below, with the transport immediately under the grid.

The main column owns the stage, transport, legend and robot table. The schedule column owns cumulative counters and event jumps. Completion, planner comparison and methodology follow the replay. Named page links move focus into each section and the skip link enters the replay workspace. The compact layout preserves document order and uses scrolling within dense tables.

## Visual encoding and motion

Steel slate and warm paper provide dark and light surfaces. Safety orange marks primary controls and active aisle events. Canvas, surface, border, text, focus, selection and feedback tokens define the UI palette. The grid uses walls, outlined goals, hatching for blocked cells, labeled robots and shape plus color for failure state. Body copy uses the system sans stack and technical values use a mono stack. The interface respects system theme until a user selects a theme, and explicit theme, run, paused tick and speed can be shared in the URL.

A frame is rendered at its recorded tick. Dashed vectors connect recorded positions and goals. The event timeline shows the configured schedule, and hatching uses the blocked cells in each frame. The completion chart shows the recorded cumulative counts and follows the same playhead. Playback advances in discrete steps, pauses in hidden tabs and supports manual seeking. Reduced motion removes ornamental transitions and preserves manual playback controls.

## Release

Ship on the design PR with the existing verification workflow. Roll back by reverting the merge commit if needed. See the [verification record](../docs/design/v3-verification.md) for viewport, input and data coverage.
