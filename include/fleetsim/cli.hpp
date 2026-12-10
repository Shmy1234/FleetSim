#pragma once

#include <optional>
#include <string>
#include <vector>

#include "fleetsim/metrics.hpp"
#include "fleetsim/simulation.hpp"

namespace fleetsim {

struct CliOptions {
  PlannerKind planner{PlannerKind::LocalRepair};
  int robots{6};
  int ticks{300};
  int seed{1};
  int failures{0};
  int interval{4};
  int seeds{5};
  std::string trace_path;
};

struct ScenarioOutput {
  Metrics metrics;
  std::string trace;
};

std::optional<CliOptions> parse_arguments(const std::vector<std::string>& arguments);
std::string usage();
ScenarioOutput run_scenario(const CliOptions& options);
std::string planner_name(PlannerKind planner);

}
