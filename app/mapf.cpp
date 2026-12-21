#include <chrono>
#include <iostream>
#include <set>
#include <string>

#include "fleetsim/prioritized_planner.hpp"
#include "fleetsim/replan_policy.hpp"

namespace {

using namespace fleetsim;

bool read_robot(Robot& robot, const GridMap& map) {
  int count{};
  auto& start = robot.position;
  auto& goal = robot.home;
  if (!(std::cin >> start.x >> start.y >> goal.x >> goal.y >> count) ||
      !map.is_free(start) || !map.is_free(goal) || count < 0 || count > 512) {
    return false;
  }
  robot.mode = RobotMode::Returning;
  for (int i = 0; i < count; ++i) {
    Cell cell{};
    if (!(std::cin >> cell.x >> cell.y) || !map.in_bounds(cell)) {
      return false;
    }
    robot.plan.push_back(cell);
  }
  return true;
}

void solve(const GridMap& map, Fleet& fleet, const ReplanPolicy& policy, Cell fault) {
  const std::set<Cell> blocked;
  const SearchLimits limits{512, 4000};
  const auto start = std::chrono::steady_clock::now();
  auto selected = policy.select(fleet, Disruption{{fault}, {}});
  const int expansions = replan_robots(fleet, selected, {map, blocked, limits, 0}).expansions;
  const auto elapsed = std::chrono::steady_clock::now() - start;
  std::cout << expansions << ' ' << std::chrono::duration<double, std::milli>(elapsed).count()
            << ' ' << selected.size() << '\n';
  for (const auto& robot : fleet) {
    std::cout << robot.plan.size();
    for (const auto& cell : robot.plan) {
      std::cout << ' ' << cell.x << ' ' << cell.y;
    }
    std::cout << '\n';
  }
}

}

int main() {
  std::string mode;
  int height{}, count{};
  fleetsim::Cell fault{};
  if (!(std::cin >> mode >> height >> count >> fault.x >> fault.y) ||
      height < 1 || height > 1000 || count < 1 || count > 1000) {
    return 2;
  }
  std::string grid;
  for (int i = 0; i < height; ++i) {
    std::string row;
    if (!(std::cin >> row) || row.size() > 1000) {
      return 2;
    }
    grid += row + '\n';
  }
  const auto map = fleetsim::GridMap::parse(grid);
  fleetsim::Fleet fleet;
  for (int i = 0; i < count; ++i) {
    fleetsim::Robot robot;
    robot.id = i;
    if (!map || !read_robot(robot, *map)) {
      return 2;
    }
    fleet.push_back(robot);
  }
  if (mode == "local") {
    solve(*map, fleet, fleetsim::LocalRepairPolicy{2}, fault);
  } else if (mode == "global") {
    solve(*map, fleet, fleetsim::GlobalReplanPolicy{}, fault);
  } else {
    return 2;
  }
}
