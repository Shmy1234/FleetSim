#include <gtest/gtest.h>

#include <algorithm>
#include <set>

#include "fleetsim/prioritized_planner.hpp"
#include "test_robots.hpp"

namespace fleetsim {
namespace {

using test_support::position_at;
using test_support::robot_heading_to;

int replan_all(Fleet& fleet, const GridMap& map, const std::set<Cell>& blocked) {
  const SearchLimits limits{};
  std::vector<RobotId> ids;
  for (const Robot& robot : fleet) {
    ids.push_back(robot.id);
  }
  return replan_robots(fleet, ids, PlanningContext{map, blocked, limits, 0}).expansions;
}

TEST(PrioritizedPlanner, PlansASingleRobotToItsGoal) {
  const GridMap map = *GridMap::parse("....\n");
  Fleet fleet{robot_heading_to(0, Cell{0, 0}, Cell{3, 0})};
  EXPECT_GT(replan_all(fleet, map, {}), 0);
  ASSERT_EQ(fleet[0].plan.size(), 3U);
  EXPECT_EQ(fleet[0].plan.back(), (Cell{3, 0}));
}

TEST(PrioritizedPlanner, HeadOnRobotsGetConflictFreePlans) {
  const GridMap map = *GridMap::parse(".....\n###.#\n");
  Fleet fleet{robot_heading_to(0, Cell{0, 0}, Cell{4, 0}),
              robot_heading_to(1, Cell{4, 0}, Cell{0, 0})};
  replan_all(fleet, map, {});
  ASSERT_FALSE(fleet[0].plan.empty());
  ASSERT_FALSE(fleet[1].plan.empty());
  EXPECT_EQ(fleet[0].plan.back(), (Cell{4, 0}));
  EXPECT_EQ(fleet[1].plan.back(), (Cell{0, 0}));
  const std::size_t steps = std::max(fleet[0].plan.size(), fleet[1].plan.size());
  for (std::size_t step = 1; step <= steps; ++step) {
    EXPECT_NE(position_at(fleet[0], step), position_at(fleet[1], step));
    const bool swapped = position_at(fleet[0], step) == position_at(fleet[1], step - 1) &&
                         position_at(fleet[1], step) == position_at(fleet[0], step - 1);
    EXPECT_FALSE(swapped);
  }
}

TEST(PrioritizedPlanner, IdleRobotIsTreatedAsAnObstacle) {
  const GridMap map = *GridMap::parse("...\n...\n");
  Robot idle;
  idle.id = 1;
  idle.position = Cell{1, 0};
  Fleet fleet{robot_heading_to(0, Cell{0, 0}, Cell{2, 0}), idle};
  replan_all(fleet, map, {});
  ASSERT_FALSE(fleet[0].plan.empty());
  EXPECT_EQ(std::count(fleet[0].plan.begin(), fleet[0].plan.end(), Cell{1, 0}), 0);
  EXPECT_TRUE(fleet[1].plan.empty());
}

TEST(PrioritizedPlanner, BrokenRobotGetsNoPlan) {
  const GridMap map = *GridMap::parse("....\n");
  Fleet fleet{robot_heading_to(0, Cell{0, 0}, Cell{3, 0})};
  fleet[0].broken_until = 5;
  replan_all(fleet, map, {});
  EXPECT_TRUE(fleet[0].plan.empty());
}

TEST(PrioritizedPlanner, UnselectedRobotsKeepTheirPlans) {
  const GridMap map = *GridMap::parse(".....\n.....\n");
  Fleet fleet{robot_heading_to(0, Cell{0, 0}, Cell{4, 0}),
              robot_heading_to(1, Cell{0, 1}, Cell{4, 1})};
  replan_all(fleet, map, {});
  const auto kept = fleet[1].plan;
  const SearchLimits limits{};
  const std::set<Cell> blocked;
  replan_robots(fleet, {0}, PlanningContext{map, blocked, limits, 0});
  EXPECT_EQ(fleet[1].plan, kept);
  EXPECT_FALSE(fleet[0].plan.empty());
}

TEST(PrioritizedPlanner, FailedSearchDivertsEarlierPathAroundOccupiedStart) {
  const GridMap map = *GridMap::parse("....\n....\n");
  Fleet fleet{robot_heading_to(0, Cell{0, 0}, Cell{2, 0}),
              robot_heading_to(1, Cell{1, 0}, Cell{3, 1})};
  replan_all(fleet, map, {{3, 1}});
  EXPECT_TRUE(fleet[1].plan.empty());
  ASSERT_EQ(fleet[0].plan.size(), 4U);
  EXPECT_EQ(fleet[0].plan.back(), (Cell{2, 0}));
  EXPECT_EQ(std::count(fleet[0].plan.begin(), fleet[0].plan.end(), Cell{1, 0}), 0);
}

TEST(PrioritizedPlanner, PartialFailureRepairsOnlyDependentRoutes) {
  const GridMap map = *GridMap::parse("....\n....\n....\n");
  Fleet fleet{robot_heading_to(0, Cell{0, 0}, Cell{2, 0}),
              robot_heading_to(1, Cell{1, 0}, Cell{3, 0}),
              robot_heading_to(2, Cell{0, 2}, Cell{2, 2})};
  fleet[0].plan = {{1, 0}, {2, 0}};
  fleet[2].plan = {{0, 2}, {1, 2}, {2, 2}};
  const auto kept = fleet[2].plan;
  const auto result = replan_robots(fleet, {1}, {map, {{3, 0}}, {}, 7});
  EXPECT_EQ(result.unresolved, (std::vector<RobotId>{1}));
  EXPECT_TRUE(fleet[1].plan.empty());
  EXPECT_EQ(fleet[2].plan, kept);
  ASSERT_EQ(fleet[0].plan.size(), 4U);
  EXPECT_EQ(fleet[0].plan.back(), (Cell{2, 0}));
  EXPECT_EQ(std::count(fleet[0].plan.begin(), fleet[0].plan.end(), Cell{1, 0}), 0);
}

TEST(PrioritizedPlanner, ParkingPropagatesThroughFutureGoals) {
  const GridMap map = *GridMap::parse("....\n");
  Fleet fleet{robot_heading_to(0, Cell{0, 0}, Cell{1, 0}),
              robot_heading_to(1, Cell{1, 0}, Cell{2, 0}),
              robot_heading_to(2, Cell{2, 0}, Cell{3, 0})};
  replan_all(fleet, map, {{3, 0}});
  for (const Robot& robot : fleet) {
    EXPECT_TRUE(robot.plan.empty());
  }
}

TEST(PrioritizedPlanner, PartialRepairRejectsInheritedSwap) {
  const GridMap map = *GridMap::parse("..\n..\n");
  Fleet fleet{robot_heading_to(0, Cell{0, 0}, Cell{1, 0}),
              robot_heading_to(1, Cell{1, 0}, Cell{0, 0})};
  fleet[0].plan = {{1, 0}};
  fleet[1].plan = {{0, 0}};
  replan_robots(fleet, {}, {map, {}, {}, 3});
  EXPECT_EQ(fleet[0].plan.size(), 1U);
  ASSERT_EQ(fleet[1].plan.size(), 3U);
  EXPECT_EQ(fleet[1].plan.back(), (Cell{0, 0}));
  EXPECT_EQ(fleet[1].plan.front(), (Cell{1, 1}));
}

TEST(PrioritizedPlanner, FailedDetourCannotSpendAnotherFullSearchBudget) {
  const GridMap map = *GridMap::parse("....\n....\n");
  Fleet fleet{robot_heading_to(0, Cell{0, 0}, Cell{2, 0}),
              robot_heading_to(1, Cell{1, 0}, Cell{3, 1})};
  const auto result = replan_robots(fleet, {0, 1}, {map, {{3, 1}}, {8, 4}, 0});
  EXPECT_EQ(result.expansions, 5);
  EXPECT_EQ(result.unresolved, (std::vector<RobotId>{0, 1}));
  EXPECT_TRUE(fleet[0].plan.empty());
  EXPECT_TRUE(fleet[1].plan.empty());
}

TEST(PrioritizedPlanner, TwoRobotExchangesRespectHeldEndpointsAndEdges) {
  const GridMap map = *GridMap::parse("...\n...\n");
  const auto cells = map.free_cells();
  for (Cell a : cells) {
    for (Cell b : cells) {
      if (a == b) {
        continue;
      }
      for (Cell goal : cells) {
        Fleet fleet{robot_heading_to(0, a, b), robot_heading_to(1, b, goal)};
        replan_robots(fleet, {1, 0}, {map, {}, {8, 8}, 0});
        for (std::size_t t = 1; t <= 9; ++t) {
          EXPECT_NE(position_at(fleet[0], t), position_at(fleet[1], t));
          EXPECT_FALSE(position_at(fleet[0], t) == position_at(fleet[1], t - 1) &&
                       position_at(fleet[1], t) == position_at(fleet[0], t - 1));
        }
      }
    }
  }
}

}
}
