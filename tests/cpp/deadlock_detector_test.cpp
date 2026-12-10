#include <gtest/gtest.h>

#include "fleetsim/deadlock_detector.hpp"

namespace fleetsim {
namespace {

TEST(WaitCycles, FindsATwoRobotCycle) {
  const auto cycles = find_wait_cycles(WaitsFor{{0, 1}, {1, 0}});
  ASSERT_EQ(cycles.size(), 1U);
  EXPECT_EQ(cycles[0], (std::vector<RobotId>{0, 1}));
}

TEST(WaitCycles, FindsALongerCycleBehindATail) {
  const auto cycles = find_wait_cycles(WaitsFor{{5, 2}, {2, 3}, {3, 4}, {4, 2}});
  ASSERT_EQ(cycles.size(), 1U);
  EXPECT_EQ(cycles[0], (std::vector<RobotId>{2, 3, 4}));
}

TEST(WaitCycles, ChainWithoutCycleIsNotADeadlock) {
  EXPECT_TRUE(find_wait_cycles(WaitsFor{{0, 1}, {1, 2}}).empty());
}

TEST(DeadlockDetector, ReportsExactlyWhenTheWindowIsReached) {
  DeadlockDetector detector(3);
  const WaitsFor cycle{{0, 1}, {1, 0}};
  EXPECT_TRUE(detector.observe(cycle).empty());
  EXPECT_TRUE(detector.observe(cycle).empty());
  EXPECT_EQ(detector.observe(cycle).size(), 1U);
  EXPECT_TRUE(detector.observe(cycle).empty());
}

TEST(DeadlockDetector, BrokenCycleResetsTheStreak) {
  DeadlockDetector detector(2);
  const WaitsFor cycle{{0, 1}, {1, 0}};
  EXPECT_TRUE(detector.observe(cycle).empty());
  EXPECT_TRUE(detector.observe(WaitsFor{}).empty());
  EXPECT_TRUE(detector.observe(cycle).empty());
  EXPECT_EQ(detector.observe(cycle).size(), 1U);
}

}  // namespace
}  // namespace fleetsim
