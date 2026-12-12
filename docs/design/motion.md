# Recorded aisle blockage

The warehouse stage reuses the trace that powers the robot inspector, collision counter and scrubber. The excerpt looks for a scheduled aisle blockage with a recorded open-to-blocked transition and a subsequent recorded clear frame. The outline and slash mark the blocked cell. The solid trail links recent recorded positions of the selected robot. The inspector exposes its position, status and goal at the same tick. The closest moving robot around the onset is selected when available. Proximity provides context and does not establish which replanning decision the blockage caused.

## Choreography

| Beat | Still frame in `local-1` | Source |
| --- | --- | --- |
| Context | Tick 64. Aisle cell 0, 7 is open. The highlighted robot has a recent trail and a recorded goal. | Recorded result from a simulated native trace. |
| Transformation | Tick 69. The aisle is first recorded as blocked. The trail advances with the same discrete frame as the robot and counters. | Recorded result from the same simulated native trace. |
| Resolution | Tick 89. The aisle is first recorded open again. The excerpt stops on this frame. | Recorded result from the same simulated native trace. |

**Trigger.** Watch aisle blockage starts the excerpt on demand with keyboard, touch or pointer. It sets the shared clock to 1× with one recorded tick every 160 ms. The default excerpt lasts 4 seconds before the last frame holds. The same controls can pause, step, scrub and reset the playhead. The action can restart the excerpt. Explicit speed changes affect only the display cadence.

**Motion.** Cell positions, selected trail, blocked-cell symbol and playhead update together. The trail covers up to eight preceding ticks and the current tick. Changes cut between frames without easing or interpolated robot positions. The goal line remains dashed. Plans and reservations are absent from the trace, so a planned detour overlay would have implied data that the simulator did not export.

**Interruption.** Pause holds the exact frame. Stepping or scrubbing cancels the excerpt boundary so the user can explore the full run. Leaving the stage or hiding the document pauses the clock. Playback does not resume until requested. Reduced motion turns Watch into Show aisle blockage. It seeks to the first blocked frame as a static still and does not start the clock. The regular Play control stays available because it only advances when the user asks, and every tick is a discrete cut. Screen readers can inspect the current tick and the selected robot without relying on color or motion. There is no audio.

**Rendering.** The stage uses the existing Canvas 2D renderer with a capped backing store. There is one replay clock and no animation loop between ticks. Replacing the run unmounts the replay and disposes its timer and observer. A trace without a complete blockage sequence retains the regular replay controls.

Generate the standard trace with `node tools/demo.mjs --no-serve`. The demo runner calls the native CLI, which captures frames in [`src/trace.cpp`](../../src/trace.cpp). The excerpt reads the trace's `blocked` cells and robot positions, while the failure schedule comes from the simulator's configured engine steps.

## Rejected

- Interpolated robot movement between cells. The simulator records whole-cell positions per tick, and tweening would show robots between cells at times the trace never captured, including apparent overlaps.
- A planned detour or reservation overlay. The trace has no plans or reservations, so any route drawn around the blocked aisle would be invented.
- Easing, camera moves and sound. They add no information about the blockage and would slow a reviewer who steps tick by tick.
- Playback while the stage is off screen. The clock pauses when the stage leaves the viewport, and the replay shortcuts only respond while it is visible, so Space still scrolls the page elsewhere.
