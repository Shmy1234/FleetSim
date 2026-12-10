#include "fleetsim/prioritized_planner.hpp"

#include <algorithm>
#include <cstddef>

#include "fleetsim/reservation_table.hpp"

namespace fleetsim {

namespace {

void reserve_robot(ReservationTable& table, const Robot& robot, Tick now) {
  if (is_broken(robot, now) || robot.plan.empty()) {
    table.reserve_parked(robot.position, now);
    return;
  }
  const std::vector<Cell> steps(robot.plan.begin(), robot.plan.end());
  table.reserve_path(robot.position, steps, now);
  table.reserve_parked(steps.back(), now + static_cast<Tick>(steps.size()));
}

bool has_search_goal(const Robot& robot, Tick now) {
  return goal_of(robot).has_value() && !is_broken(robot, now);
}

int plan_robot(Robot& robot, ReservationTable& table, const PlanningContext& context) {
  const SearchWorld world{context.map, context.blocked, table};
  const SearchRequest request{robot.position, *goal_of(robot), context.now};
  const SearchResult result = find_path(world, request, context.limits);
  if (result.path) {
    robot.plan.assign(result.path->begin(), result.path->end());
  }
  reserve_robot(table, robot, context.now);
  return result.expansions;
}

std::vector<RobotId> by_priority(const Fleet& fleet, std::vector<RobotId> robots) {
  std::sort(robots.begin(), robots.end(), [&fleet](RobotId a, RobotId b) {
    const Robot& first = fleet[static_cast<std::size_t>(a)];
    const Robot& second = fleet[static_cast<std::size_t>(b)];
    if (first.wait_ticks != second.wait_ticks) {
      return first.wait_ticks > second.wait_ticks;
    }
    return a < b;
  });
  robots.erase(std::unique(robots.begin(), robots.end()), robots.end());
  return robots;
}

}  // namespace

int replan_robots(Fleet& fleet, const std::vector<RobotId>& robots,
                  const PlanningContext& context) {
  const std::vector<RobotId> ordered = by_priority(fleet, robots);
  std::vector<char> selected(fleet.size(), 0);
  for (RobotId id : ordered) {
    selected[static_cast<std::size_t>(id)] = 1;
    fleet[static_cast<std::size_t>(id)].plan.clear();
  }
  ReservationTable table;
  for (const Robot& robot : fleet) {
    if (selected[static_cast<std::size_t>(robot.id)] == 0 ||
        !has_search_goal(robot, context.now)) {
      reserve_robot(table, robot, context.now);
    }
  }
  int expansions = 0;
  for (RobotId id : ordered) {
    Robot& robot = fleet[static_cast<std::size_t>(id)];
    if (has_search_goal(robot, context.now)) {
      expansions += plan_robot(robot, table, context);
    }
  }
  return expansions;
}

}  // namespace fleetsim
