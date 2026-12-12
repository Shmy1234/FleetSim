# FleetSim v3 verification

## Reproduce

Generate the seeded output with `node tools/demo.mjs`, build with `npm run build` and serve it with `npm run preview`. The README captures use Chrome's production preview with `?run=local-1&tick=69&theme=dark` or `theme=light`. Tick 69 is the first recorded frame with the aisle at cell 0,7 blocked in that run. The timeline lists the configured start at tick 68. The desktop captures are 1440 x 1080 and the mobile capture is 375 x 1030 so it includes the transport and failure timeline.

## Browser checks

Playwright drove installed Chrome. Both themes passed at 1440 and 375 CSS px with zero axe violations, console errors or page-level horizontal overflow. Additional checks passed at 320 px in dark mode and at 768 px in light mode. The axe run included WCAG 2.0, 2.1 and 2.2 A/AA tags available in the installed version and the best-practice tag. Expanded robot details and the table also passed. Delay, empty-manifest and HTTP-error simulations exercised both themes at 375 px. Retry recovered the real replay.

Keyboard checks covered the skip link, step and jump shortcuts, timeline seeking, zoom and arrow-key panning, fit reset, the robot table disclosure and robot selection. Space now opens the focused disclosure without starting playback. Browser checks also covered reduced motion, theme toggle and changing planners, and checked that the recorded failure markers did not overlap. The three layout treatments used the same production replay for visual comparison. README captures were reviewed against the v2 captures.

## Repository checks

The Windows Visual Studio Build Tools environment ran the repository verification script. Prettier, TypeScript, 87 Vitest tests, the native CMake build and 86 CTest cases passed. Vite built the production app. See the pull request for the Linux CI result. Manual screen-reader and owner acceptance walkthroughs remain pending.
