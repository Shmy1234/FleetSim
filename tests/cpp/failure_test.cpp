#include <gtest/gtest.h>

#include <algorithm>

#include "fleetsim/failure.hpp"

namespace fleetsim {
namespace {

FailureProfile profile_of(int count) {
  FailureProfile profile;
  profile.count = count;
  profile.horizon = 200;
  profile.duration = 15;
  profile.robot_count = 6;
  return profile;
}

TEST(FailureSchedule, SameSeedGivesSameSchedule) {
  const GridMap map = GridMap::warehouse(16, 11);
  EXPECT_EQ(generate_failures(map, profile_of(8), 3), generate_failures(map, profile_of(8), 3));
}

TEST(FailureSchedule, DifferentSeedsGiveDifferentSchedules) {
  const GridMap map = GridMap::warehouse(16, 11);
  EXPECT_NE(generate_failures(map, profile_of(8), 3), generate_failures(map, profile_of(8), 4));
}

TEST(FailureSchedule, IsSortedByStartTick) {
  const GridMap map = GridMap::warehouse(16, 11);
  const auto failures = generate_failures(map, profile_of(12), 11);
  EXPECT_TRUE(std::is_sorted(failures.begin(), failures.end(),
                             [](const Failure& a, const Failure& b) { return a.start < b.start; }));
}

TEST(FailureSchedule, ValuesStayWithinProfile) {
  const GridMap map = GridMap::warehouse(16, 11);
  const auto failures = generate_failures(map, profile_of(20), 5);
  ASSERT_EQ(failures.size(), 20U);
  for (const Failure& failure : failures) {
    EXPECT_GE(failure.start, 0);
    EXPECT_LT(failure.start, 200);
    EXPECT_EQ(failure.duration, 15);
    EXPECT_GE(failure.robot, 0);
    EXPECT_LT(failure.robot, 6);
    EXPECT_TRUE(map.is_free(failure.cell));
  }
}

TEST(FailureSchedule, ZeroCountIsEmpty) {
  const GridMap map = GridMap::warehouse(16, 11);
  EXPECT_TRUE(generate_failures(map, profile_of(0), 1).empty());
}

}  // namespace
}  // namespace fleetsim
