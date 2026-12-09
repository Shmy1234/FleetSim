#pragma once

#include <cstdint>
#include <optional>
#include <vector>

#include "fleetsim/grid_map.hpp"
#include "fleetsim/rng.hpp"
#include "fleetsim/types.hpp"

namespace fleetsim {

struct Task {
  TaskId id{0};
  Cell pickup{};
  Cell dropoff{};
  bool operator==(const Task& other) const = default;
};

class TaskStream {
 public:
  TaskStream(const GridMap& map, std::uint64_t seed, int interval_ticks);

  std::optional<Task> arrival(Tick now);

 private:
  std::vector<Cell> pickups_;
  std::vector<Cell> dropoffs_;
  SeededRng rng_;
  int interval_ticks_;
  TaskId next_id_{0};
};

}  // namespace fleetsim
