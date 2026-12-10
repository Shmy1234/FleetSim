#pragma once

#include <deque>
#include <optional>
#include <vector>

#include "fleetsim/task_stream.hpp"
#include "fleetsim/types.hpp"

namespace fleetsim {

enum class RobotMode { Idle, ToPickup, ToDropoff, Returning };

struct Robot {
  RobotId id{0};
  Cell position{};
  Cell home{};
  RobotMode mode{RobotMode::Idle};
  std::optional<Task> task;
  std::deque<Cell> plan;
  Tick broken_until{0};
  Tick slowed_until{0};
  int wait_ticks{0};
};

using Fleet = std::vector<Robot>;

std::optional<Cell> goal_of(const Robot& robot);
bool is_broken(const Robot& robot, Tick now);
bool is_slowed(const Robot& robot, Tick now);
Fleet make_fleet(const std::vector<Cell>& homes, int robot_count);

}  // namespace fleetsim
