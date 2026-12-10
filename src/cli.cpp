#include "fleetsim/cli.hpp"

#include <charconv>
#include <cstddef>
#include <cstdint>
#include <string_view>
#include <system_error>

#include "fleetsim/failure.hpp"
#include "fleetsim/grid_map.hpp"

namespace fleetsim {

namespace {

std::optional<int> parse_count(std::string_view text) {
  int value = 0;
  const char* end = text.data() + text.size();
  const auto [last, error] = std::from_chars(text.data(), end, value);
  if (error != std::errc{} || last != end || value < 0) {
    return std::nullopt;
  }
  return value;
}

std::optional<PlannerKind> parse_planner(std::string_view text) {
  if (text == "global") {
    return PlannerKind::GlobalReplan;
  }
  if (text == "local") {
    return PlannerKind::LocalRepair;
  }
  return std::nullopt;
}

bool apply_option(CliOptions& options, std::string_view name, std::string_view value) {
  if (name == "--planner") {
    const auto planner = parse_planner(value);
    options.planner = planner.value_or(options.planner);
    return planner.has_value();
  }
  const auto number = parse_count(value);
  if (!number) {
    return false;
  }
  int* target = name == "--robots"     ? &options.robots
                : name == "--ticks"    ? &options.ticks
                : name == "--seed"     ? &options.seed
                : name == "--failures" ? &options.failures
                : name == "--interval" ? &options.interval
                                       : nullptr;
  if (target != nullptr) {
    *target = *number;
  }
  return target != nullptr;
}

}  // namespace

std::optional<CliOptions> parse_arguments(const std::vector<std::string>& arguments) {
  if (arguments.size() % 2 != 0) {
    return std::nullopt;
  }
  CliOptions options;
  for (std::size_t index = 0; index < arguments.size(); index += 2) {
    if (!apply_option(options, arguments[index], arguments[index + 1])) {
      return std::nullopt;
    }
  }
  return options;
}

std::string usage() {
  return "usage: fleetsim_cli [--planner local|global] [--robots N] [--ticks N] [--seed N] "
         "[--failures N] [--interval N]\n";
}

Metrics run_scenario(const CliOptions& options) {
  const GridMap map = GridMap::warehouse(16, 11);
  FailureProfile profile;
  profile.count = options.failures;
  profile.horizon = options.ticks;
  profile.duration = 20;
  profile.robot_count = options.robots;
  const auto seed = static_cast<std::uint64_t>(options.seed);
  SimulationConfig config;
  config.robot_count = options.robots;
  config.task_interval = options.interval;
  config.task_seed = seed;
  config.planner = options.planner;
  Simulation simulation(map, config, generate_failures(map, profile, seed + 1));
  simulation.run(options.ticks);
  return simulation.metrics();
}

}  // namespace fleetsim
