#pragma once

#include <set>
#include <vector>

#include "fleetsim/fleet.hpp"
#include "fleetsim/grid_map.hpp"
#include "fleetsim/path_search.hpp"
#include "fleetsim/types.hpp"

namespace fleetsim {

struct PlanningContext {
  const GridMap& map;
  const std::set<Cell>& blocked;
  const SearchLimits& limits;
  Tick now;
};

struct PlanningResult {
  int expansions{0};
  std::vector<RobotId> unresolved;
};

PlanningResult replan_robots(Fleet& fleet, const std::vector<RobotId>& robots,
                             const PlanningContext& context);

}
