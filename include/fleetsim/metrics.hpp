#pragma once

#include <string>

namespace fleetsim {

struct Metrics {
  int ticks{0};
  int tasks_generated{0};
  int tasks_completed{0};
  int vertex_collisions{0};
  int edge_collisions{0};
  int deadlocks{0};
  int failures_applied{0};
  int replan_events{0};
  int robots_replanned{0};
  long long search_expansions{0};
  long long wait_ticks{0};
  bool operator==(const Metrics& other) const = default;
};

std::string to_json(const Metrics& metrics);

}  // namespace fleetsim
