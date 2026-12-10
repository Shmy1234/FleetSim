#include "fleetsim/movement.hpp"

#include <cstddef>
#include <optional>

namespace fleetsim {

namespace {

Cell intended_cell(const Robot& robot, const std::set<Cell>& blocked, Tick now) {
  if (robot.plan.empty() || is_broken(robot, now)) {
    return robot.position;
  }
  if (is_slowed(robot, now) && now % 2 != 0) {
    return robot.position;
  }
  const Cell next = robot.plan.front();
  return blocked.contains(next) && next != robot.position ? robot.position : next;
}

std::optional<RobotId> find_blocker(const Fleet& fleet, const std::vector<Cell>& next,
                                    std::size_t mover) {
  const Cell from = fleet[mover].position;
  const Cell to = next[mover];
  if (to == from) {
    return std::nullopt;
  }
  for (std::size_t other = 0; other < fleet.size(); ++other) {
    if (other == mover) {
      continue;
    }
    const bool other_stays = next[other] == fleet[other].position;
    const bool same_target = next[other] == to && (other_stays || other < mover);
    const bool swap = to == fleet[other].position && next[other] == from && other < mover;
    if (same_target || swap) {
      return fleet[other].id;
    }
  }
  return std::nullopt;
}

void record_stay(Robot& robot, Tick now) {
  const auto goal = goal_of(robot);
  const bool waiting = goal.has_value() && *goal != robot.position && !is_broken(robot, now);
  robot.wait_ticks = waiting ? robot.wait_ticks + 1 : 0;
}

}  // namespace

MoveResolution resolve_moves(const Fleet& fleet, const std::set<Cell>& blocked, Tick now) {
  MoveResolution resolution;
  for (const Robot& robot : fleet) {
    resolution.next_positions.push_back(intended_cell(robot, blocked, now));
  }
  bool changed = true;
  while (changed) {
    changed = false;
    for (std::size_t mover = 0; mover < fleet.size(); ++mover) {
      if (const auto blocker = find_blocker(fleet, resolution.next_positions, mover)) {
        resolution.next_positions[mover] = fleet[mover].position;
        resolution.waits_for[fleet[mover].id] = *blocker;
        changed = true;
      }
    }
  }
  return resolution;
}

void apply_moves(Fleet& fleet, const std::vector<Cell>& next_positions, Tick now) {
  for (std::size_t index = 0; index < fleet.size(); ++index) {
    Robot& robot = fleet[index];
    const Cell next = next_positions[index];
    const bool moved = next != robot.position;
    if (!robot.plan.empty() && robot.plan.front() == next) {
      robot.plan.pop_front();
    }
    robot.position = next;
    if (moved) {
      robot.wait_ticks = 0;
    } else {
      record_stay(robot, now);
    }
  }
}

}  // namespace fleetsim
