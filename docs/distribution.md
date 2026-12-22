# FleetSim local replay

Extract the entire ZIP on the platform it was built for. Install Node.js 22 or newer. In the extracted folder run `node start.mjs`, then open the printed loopback URL. Stop with Ctrl+C. No npm install, remote service or administrator privileges are needed. On Linux use `chmod +x fleetsim_cli` if your extractor dropped execute permissions.

Tab to camera buttons and use Space or Enter. Plan switches to the overhead grid. Inspect robot gives text details. Outside form fields, use Left and Right to step, Home and End to jump, and Space on the page to play or pause.

Try aisle X 0, Y 7, start 40 and duration 100. Run the engine and inspect the replay audit. A shelf such as 1,1 is rejected. The server accepts one simulation at a time. If the engine is unavailable, re-extract the complete archive. Recorded replays remain usable.

Recorded replay uses a seed-1 trace generated when this package was built. New simulation
runs the packaged engine with one extra closure. Each submission starts from the selected
scenario. Back to recorded run or choosing another recording leaves the simulation.
The URL refers to the recording. The comparison always uses the build-time benchmark.

The injected closure covers ticks 40 through 139. Jump to it in Failure schedule and check
Replay audit for the whole trace, including seeded closures. The initial frame at tick zero
counts toward the 401 frames. After restoring the engine, retry the same form.

Simulation results are illustrative. Benchmark time was measured on the build machine. FleetSim is Apache-2.0 licensed. See LICENSE and notices for bundled React, React DOM and Scheduler terms.
