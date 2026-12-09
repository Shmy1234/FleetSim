#pragma once

#include <optional>
#include <set>
#include <vector>

#include "fleetsim/grid_map.hpp"
#include "fleetsim/reservation_table.hpp"
#include "fleetsim/types.hpp"

namespace fleetsim {

struct SearchLimits {
  Tick horizon{100};
  int max_expansions{20000};
};

struct SearchRequest {
  Cell start{};
  Cell goal{};
  Tick start_time{0};
};

struct SearchWorld {
  const GridMap& map;
  const std::set<Cell>& blocked;
  const ReservationTable& reservations;
};

struct SearchResult {
  std::optional<std::vector<Cell>> path;
  int expansions{0};
};

SearchResult find_path(const SearchWorld& world, const SearchRequest& request,
                       const SearchLimits& limits);

}  // namespace fleetsim
