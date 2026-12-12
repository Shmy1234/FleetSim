#include <fstream>
#include <iostream>
#include <string>
#include <vector>

#include "fleetsim/cli.hpp"

int main(int argc, char** argv) {
  const std::vector<std::string> arguments(argv + 1, argv + argc);
  const auto options = fleetsim::parse_arguments(arguments);
  if (!options) {
    std::cerr << fleetsim::usage();
    return 2;
  }
  const std::string error = fleetsim::scenario_error(*options);
  if (!error.empty()) {
    std::cerr << error;
    return 2;
  }
  const fleetsim::ScenarioOutput output = fleetsim::run_scenario(*options);
  if (!options->trace_path.empty()) {
    std::ofstream trace(options->trace_path);
    trace << output.trace;
    if (!trace) {
      std::cerr << "cannot write trace to " << options->trace_path << '\n';
      return 4;
    }
  }
  std::cout << fleetsim::to_json(output.metrics);
  return output.metrics.vertex_collisions + output.metrics.edge_collisions == 0 ? 0 : 3;
}
