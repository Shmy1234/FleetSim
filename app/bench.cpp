#include <chrono>
#include <iostream>
#include <string>
#include <vector>

#include "fleetsim/cli.hpp"

namespace {

struct TimedRun {
  fleetsim::ScenarioOutput output;
  double wall_ms;
};

TimedRun timed_run(const fleetsim::CliOptions& options) {
  const auto start = std::chrono::steady_clock::now();
  fleetsim::ScenarioOutput output = fleetsim::run_scenario(options);
  const std::chrono::duration<double, std::milli> elapsed =
      std::chrono::steady_clock::now() - start;
  return TimedRun{output, elapsed.count()};
}

void print_run(const fleetsim::CliOptions& options, const TimedRun& run, bool first) {
  std::cout << (first ? "" : ",\n") << "{\"planner\":\""
            << fleetsim::planner_name(options.planner) << "\",\"seed\":" << options.seed
            << ",\"wall_ms\":" << run.wall_ms
            << ",\"metrics\":" << fleetsim::to_json(run.output.metrics) << '}';
}

void print_header(const fleetsim::CliOptions& options) {
  std::cout << "{\"label\":\"simulated\",\"wall_ms_label\":\"measured\",\"map\":\"warehouse 16x11\""
            << ",\"robots\":" << options.robots << ",\"ticks\":" << options.ticks
            << ",\"failures\":" << options.failures << ",\"interval\":" << options.interval
            << ",\"seeds\":" << options.seeds << ",\"runs\":[\n";
}

}

int main(int argc, char** argv) {
  const std::vector<std::string> arguments(argv + 1, argv + argc);
  const auto parsed = fleetsim::parse_arguments(arguments);
  if (!parsed) {
    std::cerr << fleetsim::usage();
    return 2;
  }
  print_header(*parsed);
  bool first = true;
  for (int seed = 1; seed <= parsed->seeds; ++seed) {
    for (const auto planner : {fleetsim::PlannerKind::LocalRepair,
                               fleetsim::PlannerKind::GlobalReplan}) {
      fleetsim::CliOptions options = *parsed;
      options.seed = seed;
      options.planner = planner;
      options.trace_path.clear();
      print_run(options, timed_run(options), first);
      first = false;
    }
  }
  std::cout << "]}\n";
  return 0;
}
