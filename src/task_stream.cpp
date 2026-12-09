#include "fleetsim/task_stream.hpp"

namespace fleetsim {

TaskStream::TaskStream(const GridMap& map, std::uint64_t seed, int interval_ticks)
    : pickups_(map.pick_cells()),
      dropoffs_(map.drop_cells()),
      rng_(seed),
      interval_ticks_(interval_ticks) {}

std::optional<Task> TaskStream::arrival(Tick now) {
  if (pickups_.empty() || dropoffs_.empty() || interval_ticks_ <= 0) {
    return std::nullopt;
  }
  if (now % interval_ticks_ != 0) {
    return std::nullopt;
  }
  const Cell pickup = pickups_[rng_.below(pickups_.size())];
  const Cell dropoff = dropoffs_[rng_.below(dropoffs_.size())];
  return Task{next_id_++, pickup, dropoff};
}

}  // namespace fleetsim
