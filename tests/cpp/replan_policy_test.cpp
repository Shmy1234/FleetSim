#include <gtest/gtest.h>

#include <algorithm>

#include "fleetsim/replan_policy.hpp"
#include "test_robots.hpp"

namespace fleetsim {
namespace {

using test_support::robot_heading_to;

bool contains(const std::vector<RobotId>& ids, RobotId id) {
  return std::find(ids.begin(), ids.end(), id) != ids.end();
}

Fleet spread_fleet() {
  Fleet fleet{robot_heading_to(0, Cell{0, 0}, Cell{1, 0}),
              robot_heading_to(1, Cell{20, 0}, Cell{21, 0}),
              robot_heading_to(2, Cell{40, 0}, Cell{41, 0})};
  fleet[2].plan = {Cell{30, 0}};
  return fleet;
}

TEST(GlobalReplanPolicy, SelectsEveryRobotOnAnyDisruption) {
  const auto selected = GlobalReplanPolicy{}.select(spread_fleet(), Disruption{{Cell{0, 0}}, {}});
  EXPECT_EQ(selected.size(), 3U);
}

TEST(GlobalReplanPolicy, SelectsNothingWithoutDisruption) {
  EXPECT_TRUE(GlobalReplanPolicy{}.select(spread_fleet(), Disruption{}).empty());
}

TEST(LocalRepairPolicy, SelectsOnlyRobotsNearTheDisruption) {
  const auto selected = LocalRepairPolicy{3}.select(spread_fleet(), Disruption{{Cell{1, 0}}, {}});
  EXPECT_TRUE(contains(selected, 0));
  EXPECT_FALSE(contains(selected, 1));
  EXPECT_FALSE(contains(selected, 2));
}

TEST(LocalRepairPolicy, SelectsRobotsWhosePlanPassesNearby) {
  const auto selected = LocalRepairPolicy{2}.select(spread_fleet(), Disruption{{Cell{31, 0}}, {}});
  EXPECT_TRUE(contains(selected, 2));
  EXPECT_FALSE(contains(selected, 0));
}

TEST(LocalRepairPolicy, AlwaysSelectsStalledRobots) {
  const auto selected = LocalRepairPolicy{1}.select(spread_fleet(), Disruption{{}, {1}});
  EXPECT_TRUE(contains(selected, 1));
  EXPECT_EQ(selected.size(), 1U);
}

TEST(LocalRepairPolicy, IgnoresIdleRobotsNearTheDisruption) {
  Fleet fleet = spread_fleet();
  fleet[0].mode = RobotMode::Idle;
  const auto selected = LocalRepairPolicy{3}.select(fleet, Disruption{{Cell{0, 0}}, {}});
  EXPECT_FALSE(contains(selected, 0));
}

}  // namespace
}  // namespace fleetsim
