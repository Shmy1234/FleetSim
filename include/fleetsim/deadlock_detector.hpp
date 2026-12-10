#pragma once

#include <map>
#include <vector>

#include "fleetsim/types.hpp"

namespace fleetsim {

using WaitsFor = std::map<RobotId, RobotId>;

std::vector<std::vector<RobotId>> find_wait_cycles(const WaitsFor& waits_for);

class DeadlockDetector {
 public:
  explicit DeadlockDetector(int window) : window_(window) {}

  std::vector<std::vector<RobotId>> observe(const WaitsFor& waits_for);

 private:
  int window_;
  std::map<std::vector<RobotId>, int> streaks_;
};

}  // namespace fleetsim
