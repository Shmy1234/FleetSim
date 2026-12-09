#pragma once

#include <cstdint>
#include <vector>

#include "fleetsim/grid_map.hpp"
#include "fleetsim/types.hpp"

namespace fleetsim {

enum class FailureKind { RobotBreakdown, BlockedAisle, SlowedRobot };

struct Failure {
  FailureKind kind{FailureKind::RobotBreakdown};
  Tick start{0};
  Tick duration{0};
  RobotId robot{-1};
  Cell cell{};
  bool operator==(const Failure& other) const = default;
};

struct FailureProfile {
  int count{0};
  Tick horizon{0};
  Tick duration{20};
  int robot_count{0};
};

std::vector<Failure> generate_failures(const GridMap& map, const FailureProfile& profile,
                                       std::uint64_t seed);

}  // namespace fleetsim
