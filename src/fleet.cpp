#include "fleetsim/fleet.hpp"

#include <algorithm>
#include <cstddef>

namespace fleetsim {

std::optional<Cell> goal_of(const Robot& robot) {
  switch (robot.mode) {
    case RobotMode::ToPickup:
      return robot.task ? std::optional<Cell>(robot.task->pickup) : std::nullopt;
    case RobotMode::ToDropoff:
      return robot.task ? std::optional<Cell>(robot.task->dropoff) : std::nullopt;
    case RobotMode::Returning:
      return robot.home;
    case RobotMode::Idle:
      return std::nullopt;
  }
  return std::nullopt;
}

bool is_broken(const Robot& robot, Tick now) { return robot.broken_until > now; }

bool is_slowed(const Robot& robot, Tick now) { return robot.slowed_until > now; }

Fleet make_fleet(const std::vector<Cell>& homes, int robot_count) {
  const auto requested = static_cast<std::size_t>(std::max(robot_count, 0));
  const std::size_t count = std::min(homes.size(), requested);
  Fleet fleet;
  for (std::size_t index = 0; index < count; ++index) {
    Robot robot;
    robot.id = static_cast<RobotId>(index);
    robot.position = homes[index];
    robot.home = homes[index];
    fleet.push_back(robot);
  }
  return fleet;
}

}  // namespace fleetsim
