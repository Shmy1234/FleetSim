#include <gtest/gtest.h>

#include "fleetsim/cli.hpp"
#include "fleetsim/grid_map.hpp"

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

TEST(CliArguments, ReadsRepeatedBlockedAisles) {
  const auto options = parse_arguments({"--block", "3,5,10,20", "--block", "6,7,0,4"});
  ASSERT_TRUE(options.has_value());
  ASSERT_EQ(options->blocks.size(), 2U);
  EXPECT_EQ(options->blocks[0].cell, (Cell{3, 5}));
  EXPECT_EQ(options->blocks[0].start, 10);
  EXPECT_EQ(options->blocks[0].duration, 20);
  EXPECT_EQ(options->blocks[1].cell, (Cell{6, 7}));
}

TEST(CliArguments, RejectsMalformedBlockedAisles) {
  EXPECT_FALSE(parse_arguments({"--block", "3,5,10"}).has_value());
  EXPECT_FALSE(parse_arguments({"--block", "3,5,10,0"}).has_value());
  EXPECT_FALSE(parse_arguments({"--block", "a,5,10,2"}).has_value());
  EXPECT_FALSE(parse_arguments({"--block", "3,5,10,2,9"}).has_value());
}

TEST(CliScenario, RejectsBlockedAislesOnWallsOrOffTheMap) {
  CliOptions options;
  options.ticks = 3;
  options.blocks = {BlockedAisle{Cell{99, 0}, 0, 2}};
  EXPECT_FALSE(scenario_error(options).empty());
  const GridMap map = GridMap::warehouse(16, 11);
  for (int y = 0; y < map.height(); ++y) {
    for (int x = 0; x < map.width(); ++x) {
      if (!map.is_free(Cell{x, y})) {
        options.blocks = {BlockedAisle{Cell{x, y}, 0, 2}};
        EXPECT_FALSE(scenario_error(options).empty());
        return;
      }
    }
  }
  FAIL() << "warehouse has no wall cell";
}

TEST(CliScenario, InjectedBlockedAisleIsRecordedAndAvoided) {
  CliOptions options;
  options.ticks = 60;
  options.robots = 6;
  options.trace_path = "unused.json";
  options.blocks = {BlockedAisle{Cell{0, 7}, 5, 30}};
  ASSERT_TRUE(scenario_error(options).empty());
  const ScenarioOutput output = run_scenario(options);
  EXPECT_NE(output.trace.find("\"kind\":\"blocked_aisle\",\"start\":5,\"duration\":30"),
            std::string::npos);
  EXPECT_NE(output.trace.find("\"blocked\":[[0,7]]"), std::string::npos);
  EXPECT_EQ(output.metrics.vertex_collisions + output.metrics.edge_collisions, 0);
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
