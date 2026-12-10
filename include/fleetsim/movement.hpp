#pragma once

#include <set>
#include <vector>

#include "fleetsim/deadlock_detector.hpp"
#include "fleetsim/fleet.hpp"
#include "fleetsim/types.hpp"

namespace fleetsim {

struct MoveResolution {
  std::vector<Cell> next_positions;
  WaitsFor waits_for;
};

MoveResolution resolve_moves(const Fleet& fleet, const std::set<Cell>& blocked, Tick now);
void apply_moves(Fleet& fleet, const std::vector<Cell>& next_positions, Tick now);

}  // namespace fleetsim
