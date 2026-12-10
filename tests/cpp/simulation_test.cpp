#include <gtest/gtest.h>

#include "fleetsim/simulation.hpp"

namespace fleetsim {
namespace {

SimulationConfig config_for(PlannerKind planner, int robots) {
  SimulationConfig config;
  config.robot_count = robots;
  config.task_interval = 4;
  config.task_seed = 11;
  config.planner = planner;
  return config;
}

std::vector<Failure> mixed_failures(const GridMap& map, int robots) {
  FailureProfile profile;
  profile.count = 8;
  profile.horizon = 200;
  profile.duration = 20;
  profile.robot_count = robots;
  return generate_failures(map, profile, 23);
}

Metrics run_scenario(PlannerKind planner, bool with_failures, Tick ticks) {
  const GridMap map = GridMap::warehouse(16, 11);
  const auto failures = with_failures ? mixed_failures(map, 6) : std::vector<Failure>{};
  Simulation simulation(map, config_for(planner, 6), failures);
  simulation.run(ticks);
  return simulation.metrics();
}

TEST(Simulation, CompletesTasksWithoutCollisionsWhenNothingFails) {
  const Metrics metrics = run_scenario(PlannerKind::LocalRepair, false, 300);
  EXPECT_EQ(metrics.ticks, 300);
  EXPECT_EQ(metrics.tasks_generated, 75);
  EXPECT_GT(metrics.tasks_completed, 0);
  EXPECT_EQ(metrics.vertex_collisions, 0);
  EXPECT_EQ(metrics.edge_collisions, 0);
}

TEST(Simulation, NeverCollidesUnderFailuresWithLocalRepair) {
  const Metrics metrics = run_scenario(PlannerKind::LocalRepair, true, 300);
  EXPECT_EQ(metrics.failures_applied, 8);
  EXPECT_EQ(metrics.vertex_collisions, 0);
  EXPECT_EQ(metrics.edge_collisions, 0);
}

TEST(Simulation, NeverCollidesUnderFailuresWithGlobalReplanning) {
  const Metrics metrics = run_scenario(PlannerKind::GlobalReplan, true, 300);
  EXPECT_EQ(metrics.vertex_collisions, 0);
  EXPECT_EQ(metrics.edge_collisions, 0);
}

TEST(Simulation, SameInputsGiveIdenticalMetrics) {
  EXPECT_EQ(run_scenario(PlannerKind::LocalRepair, true, 250),
            run_scenario(PlannerKind::LocalRepair, true, 250));
  EXPECT_EQ(run_scenario(PlannerKind::GlobalReplan, true, 250),
            run_scenario(PlannerKind::GlobalReplan, true, 250));
}

TEST(Simulation, BrokenRobotDoesNotMoveUntilRepaired) {
  const GridMap map = GridMap::warehouse(16, 11);
  const std::vector<Failure> failures{Failure{FailureKind::RobotBreakdown, 0, 50, 0, Cell{}}};
  Simulation simulation(map, config_for(PlannerKind::LocalRepair, 3), failures);
  const Cell start = simulation.fleet()[0].position;
  simulation.run(40);
  EXPECT_EQ(simulation.fleet()[0].position, start);
  EXPECT_EQ(simulation.metrics().failures_applied, 1);
}

TEST(Simulation, BlockedAisleLastsForItsDuration) {
  const GridMap map = GridMap::warehouse(16, 11);
  const std::vector<Failure> failures{Failure{FailureKind::BlockedAisle, 2, 5, -1, Cell{3, 4}}};
  Simulation simulation(map, config_for(PlannerKind::LocalRepair, 3), failures);
  simulation.run(3);
  EXPECT_TRUE(simulation.blocked_cells().contains(Cell{3, 4}));
  simulation.run(5);
  EXPECT_FALSE(simulation.blocked_cells().contains(Cell{3, 4}));
}

TEST(Simulation, FailureForAMissingRobotIsIgnored) {
  const GridMap map = GridMap::warehouse(16, 11);
  const std::vector<Failure> failures{Failure{FailureKind::SlowedRobot, 0, 5, 9, Cell{}}};
  Simulation simulation(map, config_for(PlannerKind::LocalRepair, 2), failures);
  simulation.run(2);
  EXPECT_EQ(simulation.metrics().failures_applied, 0);
}

}  // namespace
}  // namespace fleetsim
