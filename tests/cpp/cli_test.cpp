#include <gtest/gtest.h>

#include "fleetsim/cli.hpp"

namespace fleetsim {
namespace {

TEST(CliArguments, DefaultsWithoutArguments) {
  const auto options = parse_arguments({});
  ASSERT_TRUE(options.has_value());
  EXPECT_EQ(options->planner, PlannerKind::LocalRepair);
  EXPECT_EQ(options->robots, 6);
  EXPECT_EQ(options->ticks, 300);
}

TEST(CliArguments, ReadsEveryOption) {
  const auto options =
      parse_arguments({"--planner", "global", "--robots", "4", "--ticks", "120", "--seed", "9",
                       "--failures", "3", "--interval", "5"});
  ASSERT_TRUE(options.has_value());
  EXPECT_EQ(options->planner, PlannerKind::GlobalReplan);
  EXPECT_EQ(options->robots, 4);
  EXPECT_EQ(options->ticks, 120);
  EXPECT_EQ(options->seed, 9);
  EXPECT_EQ(options->failures, 3);
  EXPECT_EQ(options->interval, 5);
}

TEST(CliArguments, RejectsUnknownOptionsAndBadValues) {
  EXPECT_FALSE(parse_arguments({"--speed", "3"}).has_value());
  EXPECT_FALSE(parse_arguments({"--robots", "three"}).has_value());
  EXPECT_FALSE(parse_arguments({"--robots", "-1"}).has_value());
  EXPECT_FALSE(parse_arguments({"--planner", "cbs"}).has_value());
  EXPECT_FALSE(parse_arguments({"--robots"}).has_value());
}

TEST(CliScenario, RunsTheRequestedNumberOfTicks) {
  CliOptions options;
  options.ticks = 60;
  options.failures = 2;
  const Metrics metrics = run_scenario(options).metrics;
  EXPECT_EQ(metrics.ticks, 60);
  EXPECT_EQ(metrics.vertex_collisions, 0);
  EXPECT_EQ(metrics.edge_collisions, 0);
}

TEST(CliArguments, ReadsTraceAndSeeds) {
  const auto options = parse_arguments({"--trace", "out.json", "--seeds", "3"});
  ASSERT_TRUE(options.has_value());
  EXPECT_EQ(options->trace_path, "out.json");
  EXPECT_EQ(options->seeds, 3);
}

TEST(CliScenario, TraceHasOneFramePerTickPlusTheFinalState) {
  CliOptions options;
  options.ticks = 5;
  options.trace_path = "unused.json";
  const std::string trace = run_scenario(options).trace;
  std::size_t frames = 0;
  for (std::size_t at = trace.find("{\"t\":"); at != std::string::npos;
       at = trace.find("{\"t\":", at + 1)) {
    ++frames;
  }
  EXPECT_EQ(frames, 6U);
}

TEST(CliScenario, NoTraceWithoutATracePath) {
  CliOptions options;
  options.ticks = 5;
  EXPECT_TRUE(run_scenario(options).trace.empty());
}

}
}
