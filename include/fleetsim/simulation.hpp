#pragma once

#include <cstddef>
#include <cstdint>
#include <deque>
#include <map>
#include <memory>
#include <optional>
#include <set>
#include <vector>

#include "fleetsim/deadlock_detector.hpp"
#include "fleetsim/failure.hpp"
#include "fleetsim/fleet.hpp"
#include "fleetsim/grid_map.hpp"
#include "fleetsim/metrics.hpp"
#include "fleetsim/path_search.hpp"
#include "fleetsim/replan_policy.hpp"
#include "fleetsim/task_stream.hpp"

namespace fleetsim {

enum class PlannerKind { GlobalReplan, LocalRepair };

struct SimulationConfig {
  int robot_count{6};
  int task_interval{4};
  std::uint64_t task_seed{1};
  int stall_threshold{3};
  int deadlock_window{8};
  int repair_radius{6};
  PlannerKind planner{PlannerKind::LocalRepair};
  SearchLimits limits{};
};

class Simulation {
 public:
  Simulation(GridMap map, const SimulationConfig& config, std::vector<Failure> failures);

  void step();
  void run(Tick ticks);

  const GridMap& map() const noexcept { return map_; }
  const Metrics& metrics() const noexcept { return metrics_; }
  const Fleet& fleet() const noexcept { return fleet_; }
  const std::set<Cell>& blocked_cells() const noexcept { return blocked_; }
  Tick now() const noexcept { return now_; }

 private:
  void inject_failures(Disruption& disruption);
  void apply_failure(const Failure& failure, Disruption& disruption);
  void note_recoveries(Disruption& disruption) const;
  void refresh_blocked();
  void receive_task();
  void assign_tasks();
  std::optional<std::size_t> nearest_available_robot(const Cell& pickup) const;
  void replan(const Disruption& disruption);
  void move_robots();
  void observe_waiting(const WaitsFor& waits_for);
  void advance_modes();

  GridMap map_;
  SimulationConfig config_;
  std::vector<Failure> failures_;
  std::size_t next_failure_{0};
  TaskStream tasks_;
  std::unique_ptr<ReplanPolicy> policy_;
  DeadlockDetector deadlocks_;
  Fleet fleet_;
  std::deque<Task> queue_;
  std::map<Cell, Tick> blocked_until_;
  std::set<Cell> blocked_;
  std::set<RobotId> pending_;
  Disruption carry_;
  Metrics metrics_;
  Tick now_{0};
};

}
