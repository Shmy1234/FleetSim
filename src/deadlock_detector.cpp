#include "fleetsim/deadlock_detector.hpp"

#include <algorithm>
#include <set>
#include <utility>

namespace fleetsim {

namespace {

std::vector<RobotId> cycle_from(const WaitsFor& waits_for, RobotId start) {
  std::vector<RobotId> chain;
  RobotId current = start;
  while (true) {
    const auto seen = std::find(chain.begin(), chain.end(), current);
    if (seen != chain.end()) {
      std::vector<RobotId> cycle(seen, chain.end());
      std::sort(cycle.begin(), cycle.end());
      return cycle;
    }
    chain.push_back(current);
    const auto next = waits_for.find(current);
    if (next == waits_for.end()) {
      return {};
    }
    current = next->second;
  }
}

}  // namespace

std::vector<std::vector<RobotId>> find_wait_cycles(const WaitsFor& waits_for) {
  std::set<std::vector<RobotId>> cycles;
  for (const auto& entry : waits_for) {
    std::vector<RobotId> cycle = cycle_from(waits_for, entry.first);
    if (!cycle.empty()) {
      cycles.insert(std::move(cycle));
    }
  }
  return {cycles.begin(), cycles.end()};
}

std::vector<std::vector<RobotId>> DeadlockDetector::observe(const WaitsFor& waits_for) {
  std::map<std::vector<RobotId>, int> streaks;
  std::vector<std::vector<RobotId>> reported;
  for (const std::vector<RobotId>& cycle : find_wait_cycles(waits_for)) {
    const auto previous = streaks_.find(cycle);
    const int streak = (previous == streaks_.end() ? 0 : previous->second) + 1;
    streaks.emplace(cycle, streak);
    if (streak == window_) {
      reported.push_back(cycle);
    }
  }
  streaks_ = std::move(streaks);
  return reported;
}

}  // namespace fleetsim
