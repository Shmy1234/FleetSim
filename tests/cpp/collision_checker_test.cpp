#include <gtest/gtest.h>

#include "fleetsim/collision_checker.hpp"

namespace fleetsim {
namespace {

TEST(CollisionChecker, SeparateMovesAreClean) {
  const auto count = count_collisions({Cell{0, 0}, Cell{5, 5}}, {Cell{1, 0}, Cell{5, 4}});
  EXPECT_EQ(count, (CollisionCount{0, 0}));
}

TEST(CollisionChecker, CountsTwoRobotsInOneCell) {
  const auto count = count_collisions({Cell{0, 0}, Cell{2, 0}}, {Cell{1, 0}, Cell{1, 0}});
  EXPECT_EQ(count.vertex, 1);
}

TEST(CollisionChecker, CountsASwap) {
  const auto count = count_collisions({Cell{0, 0}, Cell{1, 0}}, {Cell{1, 0}, Cell{0, 0}});
  EXPECT_EQ(count.edge, 1);
  EXPECT_EQ(count.vertex, 0);
}

TEST(CollisionChecker, FollowingIsNotACollision) {
  const auto count = count_collisions({Cell{0, 0}, Cell{1, 0}}, {Cell{1, 0}, Cell{2, 0}});
  EXPECT_EQ(count, (CollisionCount{0, 0}));
}

}  // namespace
}  // namespace fleetsim
