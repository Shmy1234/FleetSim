#pragma once

#include <array>
#include <cstdlib>

namespace fleetsim {

using RobotId = int;
using TaskId = int;
using Tick = int;

struct Cell {
  int x{0};
  int y{0};
  bool operator==(const Cell& other) const = default;
  auto operator<=>(const Cell& other) const = default;
};

inline constexpr std::array<Cell, 4> kNeighborOffsets{{{1, 0}, {-1, 0}, {0, 1}, {0, -1}}};

inline Cell offset_cell(const Cell& cell, const Cell& delta) {
  return Cell{cell.x + delta.x, cell.y + delta.y};
}

inline int manhattan_distance(const Cell& a, const Cell& b) {
  return std::abs(a.x - b.x) + std::abs(a.y - b.y);
}

}  // namespace fleetsim
