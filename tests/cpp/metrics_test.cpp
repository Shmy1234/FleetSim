#include <gtest/gtest.h>

#include "fleetsim/metrics.hpp"

namespace fleetsim {
namespace {

TEST(MetricsJson, ContainsLabelAndCounters) {
  Metrics metrics;
  metrics.tasks_completed = 7;
  metrics.search_expansions = 1234;
  const std::string json = to_json(metrics);
  EXPECT_NE(json.find("\"label\": \"simulated\""), std::string::npos);
  EXPECT_NE(json.find("\"tasks_completed\": 7,"), std::string::npos);
  EXPECT_NE(json.find("\"vertex_collisions\": 0,"), std::string::npos);
  EXPECT_NE(json.find("\"search_expansions\": 1234,"), std::string::npos);
}

}  // namespace
}  // namespace fleetsim
