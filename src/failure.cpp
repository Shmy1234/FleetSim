#include "fleetsim/failure.hpp"

#include <algorithm>

#include "fleetsim/rng.hpp"

namespace fleetsim {

namespace {

FailureKind kind_from_index(std::size_t index) {
  switch (index) {
    case 0:
      return FailureKind::RobotBreakdown;
    case 1:
      return FailureKind::BlockedAisle;
    default:
      return FailureKind::SlowedRobot;
  }
}

Failure draw_failure(SeededRng& rng, const std::vector<Cell>& cells,
                     const FailureProfile& profile) {
  Failure failure;
  failure.kind = kind_from_index(rng.below(3));
  failure.start = static_cast<Tick>(rng.below(static_cast<std::size_t>(profile.horizon)));
  failure.duration = profile.duration;
  failure.robot = static_cast<RobotId>(rng.below(static_cast<std::size_t>(profile.robot_count)));
  failure.cell = cells[rng.below(cells.size())];
  return failure;
}

}  // namespace

std::vector<Failure> generate_failures(const GridMap& map, const FailureProfile& profile,
                                       std::uint64_t seed) {
  const std::vector<Cell> cells = map.free_cells();
  if (profile.count <= 0 || profile.horizon <= 0 || profile.robot_count <= 0 || cells.empty()) {
    return {};
  }
  SeededRng rng(seed);
  std::vector<Failure> failures;
  for (int index = 0; index < profile.count; ++index) {
    failures.push_back(draw_failure(rng, cells, profile));
  }
  std::stable_sort(failures.begin(), failures.end(),
                   [](const Failure& a, const Failure& b) { return a.start < b.start; });
  return failures;
}

}  // namespace fleetsim
