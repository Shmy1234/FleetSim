#pragma once

#include <vector>

#include "fleetsim/fleet.hpp"
#include "fleetsim/types.hpp"

namespace fleetsim {

struct Disruption {
  std::vector<Cell> cells;
  std::vector<RobotId> robots;
  bool empty() const { return cells.empty() && robots.empty(); }
};

class ReplanPolicy {
 public:
  virtual ~ReplanPolicy() = default;
  virtual std::vector<RobotId> select(const Fleet& fleet, const Disruption& disruption) const = 0;
};

class GlobalReplanPolicy : public ReplanPolicy {
 public:
  std::vector<RobotId> select(const Fleet& fleet, const Disruption& disruption) const override;
};

class LocalRepairPolicy : public ReplanPolicy {
 public:
  explicit LocalRepairPolicy(int radius) : radius_(radius) {}
  std::vector<RobotId> select(const Fleet& fleet, const Disruption& disruption) const override;

 private:
  bool is_near(const Robot& robot, const std::vector<Cell>& cells) const;

  int radius_;
};

}  // namespace fleetsim
