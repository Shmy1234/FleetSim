# FleetSim: context
## Purpose
Warehouse robot fleets face congestion, collisions, deadlocks and failures that disrupt task completion. FleetSim gives robotics researchers and warehouse engineers a software simulation for testing failure-aware coordination and recovery.
## Required release
- A C++ grid-based warehouse digital twin.
- Multi-agent path planning with collision and deadlock checks.
- Dynamic robot and infrastructure failures.
- Browser visualization of the working simulation.
## Optional extensions
- Optional: CPU MuJoCo physics and ROS 2 integration in supported online runners.
- Optional: modest perception, congestion-prediction and reinforcement-learning experiments.
- Optional: map editing, battery simulation and richer task allocation.
- Optional: WebGPU rendering where supported, with CPU-compatible required operation.
## Out of scope
- Physical robot demonstrations or required sensors.
- Describing grid robots as full-physics robots.
- Mandatory hardware-accelerated rendering.
- Claiming the appendix robot count or frame rate before measurement.
## Stack
- C++ for discrete-event simulation, planning and failure recovery.
- TypeScript and browser components for visualization.
- Candidate: React for simulation controls; CMake for native builds.
- Optional technologies: Python/PyTorch for learned guidance; OpenCV for perception.
- Optional technologies: MuJoCo for physics; ROS 2 for simulated robotics integration; WebGPU for rendering.
## Engineering constraints
- Develop, install, test, benchmark, package and demonstrate online on CPUs without mandatory spend.
- Start with the unverified planning envelope of 2 vCPUs, 4 GB RAM and 10 GB storage.
- Use GitHub Actions for builds, tests, benchmark smoke tests and release packaging.
- Seed task generation and failures; use deterministic simulation time.
- Preserve collision checking when learned guidance is enabled.
- Use licensed maps or generated fixtures; require no physical hardware.
## Evidence rules
- Label grid simulation, physics simulation and perception evaluation separately.
- Report simulated robot counts and measured planning/runtime costs separately.
- Measure collisions, deadlocks, task throughput and recovery under documented workloads.
- Use repeated paired comparisons; report rendering hardware and shared-host limits.
- Registry status is planning, with no verified release.
## Key risks
- Grid-level success may not transfer to physics simulation.
- Online support for optional robotics dependencies remains unverified.
## Open questions for the owner
- Which warehouse maps and failure scenarios should define the first benchmark?
- Which online environment and fallback can support the C++ engine and browser demo?
- Which optional physics or learning experiment should follow the grid release?
