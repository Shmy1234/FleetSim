#include <gtest/gtest.h>

#include <set>

#include "fleetsim/collision_checker.hpp"
#include "fleetsim/movement.hpp"
#include "test_robots.hpp"

namespace fleetsim {
namespace {

using test_support::robot_heading_to;

Robot moving(RobotId id, const Cell& from, const Cell& to) {
  Robot robot = robot_heading_to(id, from, to);
  robot.plan = {to};
  return robot;
}

std::vector<Cell> positions(const Fleet& fleet) {
  std::vector<Cell> cells;
  for (const Robot& robot : fleet) {
    cells.push_back(robot.position);
  }
  return cells;
}

TEST(Movement, FreeMovesAreExecuted) {
  const Fleet fleet{moving(0, Cell{0, 0}, Cell{1, 0}), moving(1, Cell{5, 0}, Cell{5, 1})};
  const auto resolution = resolve_moves(fleet, {}, 0);
  EXPECT_EQ(resolution.next_positions, (std::vector<Cell>{Cell{1, 0}, Cell{5, 1}}));
  EXPECT_TRUE(resolution.waits_for.empty());
}

TEST(Movement, LowerIdWinsASharedTarget) {
  const Fleet fleet{moving(0, Cell{0, 0}, Cell{1, 0}), moving(1, Cell{2, 0}, Cell{1, 0})};
  const auto resolution = resolve_moves(fleet, {}, 0);
  EXPECT_EQ(resolution.next_positions, (std::vector<Cell>{Cell{1, 0}, Cell{2, 0}}));
  EXPECT_EQ(resolution.waits_for.at(1), 0);
}

TEST(Movement, SwapMakesBothRobotsWait) {
  const Fleet fleet{moving(0, Cell{0, 0}, Cell{1, 0}), moving(1, Cell{1, 0}, Cell{0, 0})};
  const auto resolution = resolve_moves(fleet, {}, 0);
  EXPECT_EQ(resolution.next_positions, (std::vector<Cell>{Cell{0, 0}, Cell{1, 0}}));
  EXPECT_EQ(find_wait_cycles(resolution.waits_for).size(), 1U);
}

TEST(Movement, FollowingIntoAVacatedCellIsAllowed) {
  const Fleet fleet{moving(0, Cell{0, 0}, Cell{1, 0}), moving(1, Cell{1, 0}, Cell{2, 0})};
  const auto resolution = resolve_moves(fleet, {}, 0);
  EXPECT_EQ(resolution.next_positions, (std::vector<Cell>{Cell{1, 0}, Cell{2, 0}}));
}

TEST(Movement, BrokenRobotBlocksTheRobotBehindIt) {
  Fleet fleet{moving(0, Cell{1, 0}, Cell{2, 0}), moving(1, Cell{0, 0}, Cell{1, 0})};
  fleet[0].broken_until = 10;
  const auto resolution = resolve_moves(fleet, {}, 0);
  EXPECT_EQ(resolution.next_positions, (std::vector<Cell>{Cell{1, 0}, Cell{0, 0}}));
  EXPECT_EQ(resolution.waits_for.at(1), 0);
}

TEST(Movement, SlowedRobotMovesOnlyOnEvenTicks) {
  Fleet fleet{moving(0, Cell{0, 0}, Cell{1, 0})};
  fleet[0].slowed_until = 10;
  EXPECT_EQ(resolve_moves(fleet, {}, 1).next_positions[0], (Cell{0, 0}));
  EXPECT_EQ(resolve_moves(fleet, {}, 2).next_positions[0], (Cell{1, 0}));
}

TEST(Movement, RobotDoesNotEnterABlockedCell) {
  const Fleet fleet{moving(0, Cell{0, 0}, Cell{1, 0})};
  const std::set<Cell> blocked{Cell{1, 0}};
  EXPECT_EQ(resolve_moves(fleet, blocked, 0).next_positions[0], (Cell{0, 0}));
}

TEST(Movement, ApplyingMovesConsumesThePlanAndCountsWaits) {
  Fleet fleet{moving(0, Cell{0, 0}, Cell{1, 0}), moving(1, Cell{2, 0}, Cell{1, 0})};
  fleet[1].plan.push_back(Cell{0, 0});
  const auto resolution = resolve_moves(fleet, {}, 0);
  apply_moves(fleet, resolution.next_positions, 0);
  EXPECT_EQ(fleet[0].position, (Cell{1, 0}));
  EXPECT_TRUE(fleet[0].plan.empty());
  EXPECT_EQ(fleet[0].wait_ticks, 0);
  EXPECT_EQ(fleet[1].plan.size(), 2U);
  EXPECT_EQ(fleet[1].wait_ticks, 1);
}

TEST(Movement, ResolvedMovesNeverCollide) {
  const Fleet fleet{moving(0, Cell{0, 0}, Cell{1, 0}), moving(1, Cell{1, 0}, Cell{1, 1}),
                    moving(2, Cell{1, 1}, Cell{0, 1}), moving(3, Cell{2, 1}, Cell{1, 1}),
                    moving(4, Cell{0, 1}, Cell{0, 0})};
  const auto resolution = resolve_moves(fleet, {}, 0);
  EXPECT_EQ(count_collisions(positions(fleet), resolution.next_positions),
            (CollisionCount{0, 0}));
}

}  // namespace
}  // namespace fleetsim
