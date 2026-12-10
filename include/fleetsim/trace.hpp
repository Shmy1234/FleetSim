#pragma once

#include <optional>
#include <string>
#include <vector>

#include "fleetsim/failure.hpp"
#include "fleetsim/fleet.hpp"
#include "fleetsim/grid_map.hpp"
#include "fleetsim/metrics.hpp"
#include "fleetsim/simulation.hpp"

namespace fleetsim {

struct RobotFrame {
  Cell position{};
  RobotMode mode{RobotMode::Idle};
  bool broken{false};
  bool slowed{false};
  std::optional<Cell> goal;
};

struct Frame {
  Tick tick{0};
  std::vector<RobotFrame> robots;
  std::vector<Cell> blocked;
  Metrics metrics;
};

struct TraceRun {
  std::string planner;
  int seed{0};
  std::vector<Failure> failures;
};

Frame capture_frame(const Simulation& simulation);
std::string trace_json(const GridMap& map, const TraceRun& run, const std::vector<Frame>& frames);

}
