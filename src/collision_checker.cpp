#include "fleetsim/collision_checker.hpp"

#include <cstddef>

namespace fleetsim {

namespace {

bool is_swap(const std::vector<Cell>& before, const std::vector<Cell>& after, std::size_t i,
             std::size_t j) {
  return before[i] != after[i] && after[i] == before[j] && after[j] == before[i];
}

}  // namespace

CollisionCount count_collisions(const std::vector<Cell>& before, const std::vector<Cell>& after) {
  CollisionCount count;
  for (std::size_t i = 0; i < after.size(); ++i) {
    for (std::size_t j = i + 1; j < after.size(); ++j) {
      if (after[i] == after[j]) {
        ++count.vertex;
      } else if (is_swap(before, after, i, j)) {
        ++count.edge;
      }
    }
  }
  return count;
}

}  // namespace fleetsim
