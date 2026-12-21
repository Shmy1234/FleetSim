#include <gtest/gtest.h>

#include <algorithm>
#include <set>

#include "fleetsim/path_search.hpp"

namespace fleetsim {
namespace {

struct Fixture {
  explicit Fixture(const char* text) : map(*GridMap::parse(text)) {}

  SearchResult search(const Cell& start, const Cell& goal, Tick start_time = 0) {
    const SearchWorld world{map, blocked, reservations};
    return find_path(world, SearchRequest{start, goal, start_time}, SearchLimits{});
  }

  GridMap map;
  std::set<Cell> blocked;
  ReservationTable reservations;
};

TEST(PathSearch, FindsStraightPathInCorridor) {
  Fixture fixture(".....\n");
  const auto result = fixture.search(Cell{0, 0}, Cell{4, 0});
  ASSERT_TRUE(result.path.has_value());
  const std::vector<Cell> expected{Cell{1, 0}, Cell{2, 0}, Cell{3, 0}, Cell{4, 0}};
  EXPECT_EQ(*result.path, expected);
  EXPECT_GT(result.expansions, 0);
}

TEST(PathSearch, GoesAroundWalls) {
  Fixture fixture("...\n.#.\n...\n");
  const auto result = fixture.search(Cell{0, 1}, Cell{2, 1});
  ASSERT_TRUE(result.path.has_value());
  EXPECT_EQ(result.path->size(), 4U);
  EXPECT_EQ(result.path->back(), (Cell{2, 1}));
  EXPECT_EQ(std::count(result.path->begin(), result.path->end(), Cell{1, 1}), 0);
}

TEST(PathSearch, StartEqualsGoalGivesEmptyPath) {
  Fixture fixture("...\n");
  const auto result = fixture.search(Cell{1, 0}, Cell{1, 0});
  ASSERT_TRUE(result.path.has_value());
  EXPECT_TRUE(result.path->empty());
}

TEST(PathSearch, WaitsWhenAVertexIsReserved) {
  Fixture fixture("....\n");
  fixture.reservations.reserve_path(Cell{2, 0}, {Cell{2, 0}}, 1);
  const auto result = fixture.search(Cell{0, 0}, Cell{3, 0});
  ASSERT_TRUE(result.path.has_value());
  EXPECT_EQ(result.path->size(), 4U);
  EXPECT_NE((*result.path)[1], (Cell{2, 0}));
  EXPECT_EQ(result.path->back(), (Cell{3, 0}));
}

TEST(PathSearch, BlockedCellMakesGoalUnreachableInCorridor) {
  Fixture fixture("...\n");
  fixture.blocked.insert(Cell{1, 0});
  EXPECT_FALSE(fixture.search(Cell{0, 0}, Cell{2, 0}).path.has_value());
}

TEST(PathSearch, RobotMayLeaveABlockedStartCell) {
  Fixture fixture("...\n");
  fixture.blocked.insert(Cell{0, 0});
  const auto result = fixture.search(Cell{0, 0}, Cell{2, 0});
  ASSERT_TRUE(result.path.has_value());
  EXPECT_EQ(result.path->size(), 2U);
}

TEST(PathSearch, SwapWithAnotherRobotIsRefused) {
  Fixture fixture("...\n");
  fixture.reservations.reserve_path(Cell{1, 0}, {Cell{0, 0}}, 0);
  EXPECT_FALSE(fixture.search(Cell{0, 0}, Cell{2, 0}).path.has_value());
}

TEST(PathSearch, ParkedGoalIsUnreachable) {
  Fixture fixture("...\n");
  fixture.reservations.reserve_parked(Cell{2, 0}, 0);
  EXPECT_FALSE(fixture.search(Cell{0, 0}, Cell{2, 0}).path.has_value());
}

TEST(PathSearch, PathStartsAtTheRequestedTime) {
  Fixture fixture("....\n");
  fixture.reservations.reserve_path(Cell{2, 0}, {Cell{2, 0}}, 11);
  const auto result = fixture.search(Cell{0, 0}, Cell{3, 0}, 10);
  ASSERT_TRUE(result.path.has_value());
  EXPECT_EQ(result.path->size(), 4U);
}

TEST(PathSearch, WaitsAcrossLongReservationWithinExpansionBudget) {
  Fixture fixture("....\n");
  fixture.reservations.reserve_path(Cell{2, 0}, std::vector<Cell>(30, Cell{2, 0}), 0);
  const SearchWorld world{fixture.map, fixture.blocked, fixture.reservations};
  const auto result = find_path(world, {{0, 0}, {3, 0}, 0}, {32, 4});
  ASSERT_TRUE(result.path);
  ASSERT_EQ(result.path->size(), 32U);
  EXPECT_EQ((*result.path)[29], (Cell{1, 0}));
  EXPECT_EQ(result.path->back(), (Cell{3, 0}));
}

TEST(PathSearch, LeavesAndReentersGoalAfterFutureVisit) {
  Fixture fixture("...\n");
  fixture.reservations.reserve_path(Cell{2, 0}, {Cell{1, 0}, Cell{2, 0}}, 0);
  const auto result = fixture.search(Cell{1, 0}, Cell{1, 0});
  ASSERT_TRUE(result.path);
  EXPECT_EQ(*result.path, (std::vector<Cell>{{0, 0}, {1, 0}}));
}

}
}
