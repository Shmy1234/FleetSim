#include "fleetsim/simulation.hpp"

#include <algorithm>
#include <utility>

#include "fleetsim/collision_checker.hpp"
#include "fleetsim/movement.hpp"
#include "fleetsim/prioritized_planner.hpp"

namespace fleetsim {

namespace {

std::unique_ptr<ReplanPolicy> make_policy(const SimulationConfig& config) {
  if (config.planner == PlannerKind::GlobalReplan) {
    return std::make_unique<GlobalReplanPolicy>();
  }
  return std::make_unique<LocalRepairPolicy>(config.repair_radius);
}

std::vector<Cell> positions_of(const Fleet& fleet) {
  std::vector<Cell> cells;
  for (const Robot& robot : fleet) {
    cells.push_back(robot.position);
  }
  return cells;
}

void add_robot(Disruption& disruption, const Robot& robot) {
  disruption.robots.push_back(robot.id);
  disruption.cells.push_back(robot.position);
}

}  // namespace

Simulation::Simulation(GridMap map, const SimulationConfig& config, std::vector<Failure> failures)
    : map_(std::move(map)),
      config_(config),
      failures_(std::move(failures)),
      tasks_(map_, config.task_seed, config.task_interval),
      policy_(make_policy(config)),
      deadlocks_(config.deadlock_window),
      fleet_(make_fleet(map_.home_cells(), config.robot_count)) {
  std::stable_sort(failures_.begin(), failures_.end(),
                   [](const Failure& a, const Failure& b) { return a.start < b.start; });
}

void Simulation::run(Tick ticks) {
  for (Tick tick = 0; tick < ticks; ++tick) {
    step();
  }
}

void Simulation::step() {
  Disruption disruption = std::exchange(carry_, Disruption{});
  inject_failures(disruption);
  refresh_blocked();
  receive_task();
  assign_tasks();
  replan(disruption);
  move_robots();
  advance_modes();
  ++metrics_.ticks;
  ++now_;
}

void Simulation::inject_failures(Disruption& disruption) {
  while (next_failure_ < failures_.size() && failures_[next_failure_].start <= now_) {
    apply_failure(failures_[next_failure_], disruption);
    ++next_failure_;
  }
  note_recoveries(disruption);
}

void Simulation::apply_failure(const Failure& failure, Disruption& disruption) {
  const Tick until = now_ + failure.duration;
  if (failure.kind == FailureKind::BlockedAisle) {
    Tick& blocked_until = blocked_until_[failure.cell];
    blocked_until = std::max(blocked_until, until);
    disruption.cells.push_back(failure.cell);
    ++metrics_.failures_applied;
    return;
  }
  if (failure.robot < 0 || static_cast<std::size_t>(failure.robot) >= fleet_.size()) {
    return;
  }
  Robot& robot = fleet_[static_cast<std::size_t>(failure.robot)];
  Tick& robot_until =
      failure.kind == FailureKind::RobotBreakdown ? robot.broken_until : robot.slowed_until;
  robot_until = std::max(robot_until, until);
  add_robot(disruption, robot);
  ++metrics_.failures_applied;
}

void Simulation::note_recoveries(Disruption& disruption) const {
  for (const Robot& robot : fleet_) {
    if (robot.broken_until > 0 && robot.broken_until == now_) {
      add_robot(disruption, robot);
    }
  }
}

void Simulation::refresh_blocked() {
  std::erase_if(blocked_until_, [this](const auto& entry) { return entry.second <= now_; });
  blocked_.clear();
  for (const auto& entry : blocked_until_) {
    blocked_.insert(entry.first);
  }
}

void Simulation::receive_task() {
  if (const auto task = tasks_.arrival(now_)) {
    queue_.push_back(*task);
    ++metrics_.tasks_generated;
  }
}

std::optional<std::size_t> Simulation::nearest_available_robot(const Cell& pickup) const {
  std::optional<std::size_t> best;
  for (std::size_t index = 0; index < fleet_.size(); ++index) {
    const Robot& robot = fleet_[index];
    const bool available = robot.mode == RobotMode::Idle || robot.mode == RobotMode::Returning;
    if (!available || is_broken(robot, now_)) {
      continue;
    }
    if (!best || manhattan_distance(robot.position, pickup) <
                     manhattan_distance(fleet_[*best].position, pickup)) {
      best = index;
    }
  }
  return best;
}

void Simulation::assign_tasks() {
  while (!queue_.empty()) {
    const auto chosen = nearest_available_robot(queue_.front().pickup);
    if (!chosen) {
      return;
    }
    Robot& robot = fleet_[*chosen];
    robot.task = queue_.front();
    robot.mode = RobotMode::ToPickup;
    queue_.pop_front();
    pending_.insert(robot.id);
  }
}

void Simulation::replan(const Disruption& disruption) {
  std::set<RobotId> chosen = std::exchange(pending_, {});
  for (RobotId id : policy_->select(fleet_, disruption)) {
    chosen.insert(id);
  }
  if (chosen.empty()) {
    return;
  }
  const std::vector<RobotId> robots(chosen.begin(), chosen.end());
  const PlanningContext context{map_, blocked_, config_.limits, now_};
  metrics_.search_expansions += replan_robots(fleet_, robots, context);
  ++metrics_.replan_events;
  metrics_.robots_replanned += static_cast<int>(robots.size());
}

void Simulation::move_robots() {
  const std::vector<Cell> before = positions_of(fleet_);
  const MoveResolution resolution = resolve_moves(fleet_, blocked_, now_);
  apply_moves(fleet_, resolution.next_positions, now_);
  const CollisionCount collisions = count_collisions(before, positions_of(fleet_));
  metrics_.vertex_collisions += collisions.vertex;
  metrics_.edge_collisions += collisions.edge;
  observe_waiting(resolution.waits_for);
}

void Simulation::observe_waiting(const WaitsFor& waits_for) {
  for (const std::vector<RobotId>& cycle : deadlocks_.observe(waits_for)) {
    ++metrics_.deadlocks;
    for (RobotId id : cycle) {
      add_robot(carry_, fleet_[static_cast<std::size_t>(id)]);
    }
  }
  for (const Robot& robot : fleet_) {
    if (robot.wait_ticks > 0) {
      ++metrics_.wait_ticks;
    }
    if (robot.wait_ticks > 0 && robot.wait_ticks % std::max(config_.stall_threshold, 1) == 0) {
      add_robot(carry_, robot);
    }
  }
}

void Simulation::advance_modes() {
  for (Robot& robot : fleet_) {
    if (robot.mode == RobotMode::ToPickup && robot.position == robot.task->pickup) {
      robot.mode = RobotMode::ToDropoff;
      pending_.insert(robot.id);
    } else if (robot.mode == RobotMode::ToDropoff && robot.position == robot.task->dropoff) {
      ++metrics_.tasks_completed;
      robot.task.reset();
      robot.mode = RobotMode::Returning;
      pending_.insert(robot.id);
    } else if (robot.mode == RobotMode::Returning && robot.position == robot.home) {
      robot.mode = RobotMode::Idle;
      robot.plan.clear();
    }
  }
}

}  // namespace fleetsim
