# FleetSim

A failure-aware simulation of autonomous warehouse robot fleets for studying multi-agent path planning, congestion and recovery when robots or aisles fail.

## Problem

Large robot fleets suffer from congestion, deadlocks, collisions, inefficient routes and poor recovery when robots or warehouse infrastructure fail.

## Target Audience

Warehouse automation and logistics companies, robotics researchers, autonomous-systems engineers and robotics startups.

## Proposed Solution

A grid-based warehouse digital twin. It combines classical multi-agent planning with congestion-aware routing and rolling-horizon replanning under injected failures, while collision checking is always preserved as a hard constraint. A browser visualization shows fleet behavior and metrics.

## Core Technical Contribution

A C++ discrete-event simulation engine with reservation-table movement, time-expanded planning, conflict resolution, deadlock and collision checks, dynamic failure injection and recovery algorithms.

## Planned Technology

- **Required core:** C++, CMake, Python (experiments), TypeScript with browser visualization.
- **Optional extensions:** CPU MuJoCo or ROS 2 integration and modest learned congestion prediction or perception experiments in supported runners.

Grid robots are not full-physics robots, and there is no physical robot demonstration.

## Research Direction

Failure-aware lifelong multi-agent planning under dynamic warehouse congestion. Planned baselines are A\* as a reference, prioritized planning, PIBT, rolling-horizon planning and published lifelong MAPF algorithms.

## Development Status

**Planning.** No implementation exists yet.

## Roadmap

1. Grid warehouse model and discrete-event engine with collision invariants.
2. Baseline multi-agent planners.
3. Failure injection and recovery.
4. Congestion-aware replanning.
5. Browser visualization.
6. Evaluation and paper.

## Portfolio

[sahilregonda.com/fleetsim](https://sahilregonda.com/fleetsim) (planned; this page does not exist yet).
