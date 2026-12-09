#pragma once

#include <optional>
#include <string_view>
#include <vector>

#include "fleetsim/types.hpp"

namespace fleetsim {

class GridMap {
 public:
  static std::optional<GridMap> parse(std::string_view text);
  static GridMap warehouse(int width, int height);

  int width() const noexcept { return width_; }
  int height() const noexcept { return height_; }
  bool in_bounds(const Cell& cell) const noexcept;
  bool is_free(const Cell& cell) const noexcept;
  std::vector<Cell> free_cells() const;
  std::vector<Cell> pick_cells() const;
  std::vector<Cell> drop_cells() const;
  std::vector<Cell> home_cells() const;

 private:
  GridMap(int width, int height, std::vector<char> free);
  bool touches_wall(const Cell& cell) const;
  std::vector<Cell> free_cells_in_rows(int first_row, int last_row) const;

  int width_;
  int height_;
  std::vector<char> free_;
};

}  // namespace fleetsim
