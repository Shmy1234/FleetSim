#include "fleetsim/replan_policy.hpp"

#include <algorithm>

namespace fleetsim {

std::vector<RobotId> GlobalReplanPolicy::select(const Fleet& fleet,
                                                const Disruption& disruption) const {
  std::vector<RobotId> selected;
  if (disruption.empty()) {
    return selected;
  }
  for (const Robot& robot : fleet) {
    selected.push_back(robot.id);
  }
  return selected;
}

bool LocalRepairPolicy::is_near(const Robot& robot, const std::vector<Cell>& cells) const {
  const auto within_radius = [&](const Cell& candidate) {
    return std::any_of(cells.begin(), cells.end(), [&](const Cell& center) {
      return manhattan_distance(candidate, center) <= radius_;
    });
  };
  return within_radius(robot.position) ||
         std::any_of(robot.plan.begin(), robot.plan.end(), within_radius);
}

std::vector<RobotId> LocalRepairPolicy::select(const Fleet& fleet,
                                               const Disruption& disruption) const {
  std::vector<RobotId> selected = disruption.robots;
  for (const Robot& robot : fleet) {
    if (goal_of(robot).has_value() && is_near(robot, disruption.cells)) {
      selected.push_back(robot.id);
    }
  }
  return selected;
}

}  // namespace fleetsim
