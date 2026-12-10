#pragma once

#include <cstddef>

#include "fleetsim/fleet.hpp"

namespace fleetsim::test_support {

inline Robot robot_heading_to(RobotId id, const Cell& position, const Cell& goal) {
  Robot robot;
  robot.id = id;
  robot.position = position;
  robot.home = position;
  robot.mode = RobotMode::ToPickup;
  robot.task = Task{id, goal, goal};
  return robot;
}

inline Cell position_at(const Robot& robot, std::size_t step) {
  if (robot.plan.empty() || step == 0) {
    return robot.position;
  }
  return step <= robot.plan.size() ? robot.plan[step - 1] : robot.plan.back();
}

}  // namespace fleetsim::test_support
