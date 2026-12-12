#include "fleetsim/cli.hpp"

#include <charconv>
#include <cstddef>
#include <cstdint>
#include <string>
#include <string_view>
#include <system_error>

#include "fleetsim/failure.hpp"
#include "fleetsim/grid_map.hpp"
#include "fleetsim/trace.hpp"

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

std::optional<BlockedAisle> parse_block(std::string_view text) {
  std::vector<int> parts;
  while (true) {
    const std::size_t comma = text.find(',');
    const auto part = parse_count(text.substr(0, comma));
    if (!part) {
      return std::nullopt;
    }
    parts.push_back(*part);
    if (comma == std::string_view::npos) {
      break;
    }
    text.remove_prefix(comma + 1);
  }
  if (parts.size() != 4 || parts[3] == 0) {
    return std::nullopt;
  }
  return BlockedAisle{Cell{parts[0], parts[1]}, parts[2], parts[3]};
}

bool apply_option(CliOptions& options, std::string_view name, std::string_view value) {
  if (name == "--block") {
    const auto block = parse_block(value);
    if (block) {
      options.blocks.push_back(*block);
    }
    return block.has_value();
  }
  if (name == "--trace") {
    options.trace_path = std::string(value);
    return !value.empty();
  }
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
                : name == "--seeds"    ? &options.seeds
                                       : nullptr;
  if (target != nullptr) {
    *target = *number;
  }
  return target != nullptr;
}

FailureProfile failure_profile(const CliOptions& options) {
  FailureProfile profile;
  profile.count = options.failures;
  profile.horizon = options.ticks;
  profile.duration = 20;
  profile.robot_count = options.robots;
  return profile;
}

SimulationConfig simulation_config(const CliOptions& options) {
  SimulationConfig config;
  config.robot_count = options.robots;
  config.task_interval = options.interval;
  config.task_seed = static_cast<std::uint64_t>(options.seed);
  config.planner = options.planner;
  return config;
}

}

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
         "[--failures N] [--interval N] [--seeds N] [--trace FILE]\n";
}

std::string planner_name(PlannerKind planner) {
  return planner == PlannerKind::GlobalReplan ? "global" : "local";
}

namespace {
GridMap scenario_map() { return GridMap::warehouse(16, 11); }
}

std::string scenario_error(const CliOptions& options) {
  const GridMap map = scenario_map();
  for (const BlockedAisle& block : options.blocks) {
    if (!map.in_bounds(block.cell) || !map.is_free(block.cell)) {
      return "blocked aisle " + std::to_string(block.cell.x) + "," +
             std::to_string(block.cell.y) + " is not an open warehouse cell\n";
    }
  }
  return "";
}

ScenarioOutput run_scenario(const CliOptions& options) {
  const GridMap map = scenario_map();
  const auto seed = static_cast<std::uint64_t>(options.seed);
  std::vector<Failure> failures = generate_failures(map, failure_profile(options), seed + 1);
  for (const BlockedAisle& block : options.blocks) {
    failures.push_back(Failure{FailureKind::BlockedAisle, block.start, block.duration, -1, block.cell});
  }
  Simulation simulation(map, simulation_config(options), failures);
  const bool tracing = !options.trace_path.empty();
  std::vector<Frame> frames;
  for (Tick tick = 0; tick < options.ticks; ++tick) {
    if (tracing) {
      frames.push_back(capture_frame(simulation));
    }
    simulation.step();
  }
  ScenarioOutput output{simulation.metrics(), ""};
  if (tracing) {
    frames.push_back(capture_frame(simulation));
    output.trace = trace_json(map, TraceRun{planner_name(options.planner), options.seed, failures},
                              frames);
  }
  return output;
}

}
