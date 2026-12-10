#include <gtest/gtest.h>

#include "fleetsim/fleet.hpp"

namespace fleetsim {
namespace {

TEST(Fleet, RobotsStartAtTheirHomes) {
  const Fleet fleet = make_fleet({Cell{0, 5}, Cell{1, 5}, Cell{2, 5}}, 2);
  ASSERT_EQ(fleet.size(), 2U);
  EXPECT_EQ(fleet[1].id, 1);
  EXPECT_EQ(fleet[1].position, (Cell{1, 5}));
  EXPECT_EQ(fleet[1].home, (Cell{1, 5}));
  EXPECT_EQ(fleet[1].mode, RobotMode::Idle);
}

TEST(Fleet, RobotCountIsCappedByHomeCount) {
  EXPECT_EQ(make_fleet({Cell{0, 0}}, 4).size(), 1U);
}

TEST(Fleet, GoalFollowsTheRobotMode) {
  Robot robot;
  robot.home = Cell{9, 9};
  robot.task = Task{1, Cell{1, 1}, Cell{2, 2}};
  EXPECT_FALSE(goal_of(robot).has_value());
  robot.mode = RobotMode::ToPickup;
  EXPECT_EQ(goal_of(robot), (Cell{1, 1}));
  robot.mode = RobotMode::ToDropoff;
  EXPECT_EQ(goal_of(robot), (Cell{2, 2}));
  robot.mode = RobotMode::Returning;
  EXPECT_EQ(goal_of(robot), (Cell{9, 9}));
}

TEST(Fleet, BrokenAndSlowedUntilTheirEndTick) {
  Robot robot;
  robot.broken_until = 10;
  robot.slowed_until = 4;
  EXPECT_TRUE(is_broken(robot, 9));
  EXPECT_FALSE(is_broken(robot, 10));
  EXPECT_TRUE(is_slowed(robot, 3));
  EXPECT_FALSE(is_slowed(robot, 4));
}

}  // namespace
}  // namespace fleetsim
