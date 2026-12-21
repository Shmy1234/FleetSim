#include "fleetsim/prioritized_planner.hpp"

#include <algorithm>
#include <cstddef>
#include <map>
#include <numeric>
#include <utility>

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

bool compatible(const Robot& robot, const ReservationTable& table, const PlanningContext& context) {
  Cell previous = robot.position;
  Tick time = context.now;
  for (const Cell cell : robot.plan) {
    if (!context.map.is_free(cell) || context.blocked.contains(cell) ||
        manhattan_distance(previous, cell) > 1 || table.is_swap_taken(previous, cell, time) ||
        table.is_vertex_taken(cell, time + 1)) {
      return false;
    }
    previous = cell;
    ++time;
  }
  return table.is_free_from(previous, time);
}

std::vector<RobotId> invalidate_dependents(Fleet& fleet) {
  std::map<Cell, std::vector<RobotId>> visitors;
  std::vector<Cell> parked;
  for (const Robot& robot : fleet) {
    if (robot.plan.empty()) {
      parked.push_back(robot.position);
    }
    for (Cell cell : robot.plan) {
      visitors[cell].push_back(robot.id);
    }
  }
  std::vector<RobotId> repair;
  while (!parked.empty()) {
    const Cell cell = parked.back();
    parked.pop_back();
    for (RobotId id : visitors[cell]) {
      Robot& robot = fleet[static_cast<std::size_t>(id)];
      if (!robot.plan.empty()) {
        robot.plan.clear();
        parked.push_back(robot.position);
        repair.push_back(id);
      }
    }
  }
  return repair;
}

std::vector<RobotId> prepare(Fleet& fleet, std::vector<RobotId> selected,
                             ReservationTable& table, const PlanningContext& context) {
  std::set<RobotId> pending(selected.begin(), selected.end());
  for (Robot& robot : fleet) {
    if (pending.contains(robot.id) || !has_search_goal(robot, context.now)) {
      robot.plan.clear();
    }
    if (!has_search_goal(robot, context.now)) {
      reserve_robot(table, robot, context.now);
    } else if (!pending.contains(robot.id)) {
      if (robot.plan.empty() || compatible(robot, table, context)) {
        reserve_robot(table, robot, context.now);
      } else {
        robot.plan.clear();
        selected.push_back(robot.id);
      }
    }
  }
  return by_priority(fleet, std::move(selected));
}

void repair_dependents(Fleet& fleet, const PlanningContext& context, std::vector<int>& work) {
  const auto repair = by_priority(fleet, invalidate_dependents(fleet));
  if (repair.empty()) {
    return;
  }
  ReservationTable table;
  std::set<Cell> blocked = context.blocked;
  const std::set<RobotId> pending(repair.begin(), repair.end());
  for (const Robot& robot : fleet) {
    if (pending.contains(robot.id)) {
      blocked.insert(robot.position);
    } else {
      reserve_robot(table, robot, context.now);
    }
  }
  for (RobotId id : repair) {
    const auto index = static_cast<std::size_t>(id);
    Robot& robot = fleet[index];
    if (!context.blocked.contains(robot.position)) {
      blocked.erase(robot.position);
    }
    SearchLimits remaining = context.limits;
    remaining.max_expansions -= work[index];
    if (has_search_goal(robot, context.now) && remaining.max_expansions > 0) {
      work[index] += plan_robot(robot, table, {context.map, blocked, remaining, context.now});
    } else {
      reserve_robot(table, robot, context.now);
    }
  }
}

}

PlanningResult replan_robots(Fleet& fleet, const std::vector<RobotId>& robots,
                             const PlanningContext& context) {
  ReservationTable table;
  std::vector<int> work(fleet.size());
  for (RobotId id : prepare(fleet, robots, table, context)) {
    const auto index = static_cast<std::size_t>(id);
    Robot& robot = fleet[index];
    if (has_search_goal(robot, context.now)) {
      work[index] = plan_robot(robot, table, context);
    }
  }
  repair_dependents(fleet, context, work);
  PlanningResult result;
  result.expansions = std::accumulate(work.begin(), work.end(), 0);
  for (const Robot& robot : fleet) {
    if (has_search_goal(robot, context.now) &&
        goal_of(robot) != (robot.plan.empty() ? robot.position : robot.plan.back())) {
      result.unresolved.push_back(robot.id);
    }
  }
  return result;
}

}
