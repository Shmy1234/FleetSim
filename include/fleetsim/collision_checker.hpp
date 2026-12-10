#pragma once

#include <vector>

#include "fleetsim/types.hpp"

namespace fleetsim {

struct CollisionCount {
  int vertex{0};
  int edge{0};
  bool operator==(const CollisionCount& other) const = default;
};

CollisionCount count_collisions(const std::vector<Cell>& before, const std::vector<Cell>& after);

}  // namespace fleetsim
