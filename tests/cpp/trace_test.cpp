#include <gtest/gtest.h>

#include <string>

#include "fleetsim/trace.hpp"

namespace fleetsim {
namespace {

bool has(const std::string& text, const std::string& part) {
  return text.find(part) != std::string::npos;
}

TEST(Trace, CaptureRecordsEveryRobotAndTheTick) {
  const GridMap map = GridMap::warehouse(16, 11);
  SimulationConfig config;
  config.robot_count = 3;
  Simulation simulation(map, config, {});
  simulation.run(4);
  const Frame frame = capture_frame(simulation);
  EXPECT_EQ(frame.tick, 4);
  EXPECT_EQ(frame.robots.size(), 3U);
  EXPECT_EQ(frame.metrics.ticks, 4);
}

TEST(Trace, JsonHasHeaderWallsFailuresAndFrames) {
  const GridMap map = *GridMap::parse(".#\n..\n");
  TraceRun run{"local", 7, {Failure{FailureKind::BlockedAisle, 3, 5, -1, Cell{0, 1}}}};
  Frame frame;
  frame.tick = 2;
  frame.robots.push_back(RobotFrame{Cell{0, 0}, RobotMode::ToPickup, false, true, Cell{1, 1}});
  frame.blocked.push_back(Cell{0, 1});
  const std::string json = trace_json(map, run, {frame});
  EXPECT_TRUE(has(json, "\"label\":\"simulated\",\"planner\":\"local\",\"seed\":7"));
  EXPECT_TRUE(has(json, "\"width\":2,\"height\":2"));
  EXPECT_TRUE(has(json, "\"walls\":[[1,0]]"));
  EXPECT_TRUE(has(json, "{\"kind\":\"blocked_aisle\",\"start\":3,\"duration\":5"));
  EXPECT_TRUE(has(json, "{\"p\":[0,0],\"m\":\"to_pickup\",\"b\":0,\"s\":1,\"g\":[1,1]}"));
  EXPECT_TRUE(has(json, "\"blocked\":[[0,1]]"));
}

}
}
