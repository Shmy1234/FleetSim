#include "fleetsim/metrics.hpp"

#include <sstream>

namespace fleetsim {

std::string to_json(const Metrics& metrics) {
  std::ostringstream out;
  out << "{\n"
      << "  \"label\": \"simulated\",\n"
      << "  \"ticks\": " << metrics.ticks << ",\n"
      << "  \"tasks_generated\": " << metrics.tasks_generated << ",\n"
      << "  \"tasks_completed\": " << metrics.tasks_completed << ",\n"
      << "  \"vertex_collisions\": " << metrics.vertex_collisions << ",\n"
      << "  \"edge_collisions\": " << metrics.edge_collisions << ",\n"
      << "  \"deadlocks\": " << metrics.deadlocks << ",\n"
      << "  \"failures_applied\": " << metrics.failures_applied << ",\n"
      << "  \"replan_events\": " << metrics.replan_events << ",\n"
      << "  \"robots_replanned\": " << metrics.robots_replanned << ",\n"
      << "  \"search_expansions\": " << metrics.search_expansions << ",\n"
      << "  \"wait_ticks\": " << metrics.wait_ticks << "\n"
      << "}\n";
  return out.str();
}

}  // namespace fleetsim
