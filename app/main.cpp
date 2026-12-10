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
  const fleetsim::Metrics metrics = fleetsim::run_scenario(*options);
  std::cout << fleetsim::to_json(metrics);
  return metrics.vertex_collisions + metrics.edge_collisions == 0 ? 0 : 3;
}
