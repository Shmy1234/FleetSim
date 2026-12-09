#include "fleetsim/grid_map.hpp"

#include <algorithm>
#include <cstddef>
#include <string>
#include <utility>

namespace fleetsim {

namespace {

std::vector<std::string> split_lines(std::string_view text) {
  std::vector<std::string> lines;
  std::string current;
  for (char symbol : text) {
    if (symbol == '\n') {
      lines.push_back(current);
      current.clear();
    } else if (symbol != '\r') {
      current.push_back(symbol);
    }
  }
  if (!current.empty()) {
    lines.push_back(current);
  }
  return lines;
}

bool is_warehouse_shelf(int x, int y, int width, int height) {
  const bool inside = x >= 1 && x <= width - 2 && y >= 1 && y <= height - 3;
  return inside && (x % 4 == 1 || x % 4 == 2) && (y % 5 >= 1 && y % 5 <= 3);
}

}  // namespace

GridMap::GridMap(int width, int height, std::vector<char> free)
    : width_(width), height_(height), free_(std::move(free)) {}

std::optional<GridMap> GridMap::parse(std::string_view text) {
  const std::vector<std::string> lines = split_lines(text);
  if (lines.empty() || lines.front().empty()) {
    return std::nullopt;
  }
  const std::size_t width = lines.front().size();
  std::vector<char> free;
  for (const std::string& line : lines) {
    if (line.size() != width) {
      return std::nullopt;
    }
    for (char symbol : line) {
      if (symbol != '.' && symbol != '#') {
        return std::nullopt;
      }
      free.push_back(symbol == '.' ? char{1} : char{0});
    }
  }
  return GridMap(static_cast<int>(width), static_cast<int>(lines.size()), std::move(free));
}

GridMap GridMap::warehouse(int width, int height) {
  std::vector<char> free;
  for (int y = 0; y < height; ++y) {
    for (int x = 0; x < width; ++x) {
      free.push_back(is_warehouse_shelf(x, y, width, height) ? char{0} : char{1});
    }
  }
  return GridMap(width, height, std::move(free));
}

bool GridMap::in_bounds(const Cell& cell) const noexcept {
  return cell.x >= 0 && cell.y >= 0 && cell.x < width_ && cell.y < height_;
}

bool GridMap::is_free(const Cell& cell) const noexcept {
  return in_bounds(cell) &&
         free_[static_cast<std::size_t>(cell.y) * static_cast<std::size_t>(width_) +
               static_cast<std::size_t>(cell.x)] != 0;
}

std::vector<Cell> GridMap::free_cells() const { return free_cells_in_rows(0, height_ - 1); }

std::vector<Cell> GridMap::free_cells_in_rows(int first_row, int last_row) const {
  std::vector<Cell> cells;
  for (int y = std::max(first_row, 0); y <= std::min(last_row, height_ - 1); ++y) {
    for (int x = 0; x < width_; ++x) {
      if (is_free(Cell{x, y})) {
        cells.push_back(Cell{x, y});
      }
    }
  }
  return cells;
}

bool GridMap::touches_wall(const Cell& cell) const {
  return std::any_of(kNeighborOffsets.begin(), kNeighborOffsets.end(), [&](const Cell& delta) {
    const Cell neighbor = offset_cell(cell, delta);
    return in_bounds(neighbor) && !is_free(neighbor);
  });
}

std::vector<Cell> GridMap::pick_cells() const {
  std::vector<Cell> picks;
  for (const Cell& cell : free_cells_in_rows(0, height_ - 3)) {
    if (touches_wall(cell)) {
      picks.push_back(cell);
    }
  }
  return picks;
}

std::vector<Cell> GridMap::drop_cells() const {
  return free_cells_in_rows(height_ - 2, height_ - 2);
}

std::vector<Cell> GridMap::home_cells() const {
  return free_cells_in_rows(height_ - 1, height_ - 1);
}

}  // namespace fleetsim
