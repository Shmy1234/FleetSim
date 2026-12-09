#include <gtest/gtest.h>

#include "fleetsim/grid_map.hpp"

namespace fleetsim {
namespace {

TEST(GridMapParse, ReadsDimensionsAndCells) {
  const auto map = GridMap::parse("..#\n...\n");
  ASSERT_TRUE(map.has_value());
  EXPECT_EQ(map->width(), 3);
  EXPECT_EQ(map->height(), 2);
  EXPECT_TRUE(map->is_free(Cell{0, 0}));
  EXPECT_FALSE(map->is_free(Cell{2, 0}));
  EXPECT_TRUE(map->is_free(Cell{2, 1}));
}

TEST(GridMapParse, RejectsRaggedRows) {
  EXPECT_FALSE(GridMap::parse("..\n...\n").has_value());
}

TEST(GridMapParse, RejectsUnknownSymbols) {
  EXPECT_FALSE(GridMap::parse("..x\n").has_value());
}

TEST(GridMapParse, RejectsEmptyText) {
  EXPECT_FALSE(GridMap::parse("").has_value());
}

TEST(GridMapBounds, OutOfBoundsCellsAreNotFree) {
  const auto map = GridMap::parse("..\n..\n");
  ASSERT_TRUE(map.has_value());
  EXPECT_FALSE(map->is_free(Cell{-1, 0}));
  EXPECT_FALSE(map->is_free(Cell{0, 2}));
  EXPECT_FALSE(map->in_bounds(Cell{2, 0}));
}

TEST(GridMapWarehouse, HasShelvesAndFreeBorderRows) {
  const GridMap map = GridMap::warehouse(16, 11);
  EXPECT_FALSE(map.is_free(Cell{1, 1}));
  EXPECT_FALSE(map.is_free(Cell{2, 3}));
  EXPECT_TRUE(map.is_free(Cell{3, 1}));
  EXPECT_TRUE(map.is_free(Cell{1, 0}));
  EXPECT_TRUE(map.is_free(Cell{1, 10}));
}

TEST(GridMapWarehouse, HomesAreBottomRowAndDropsAreAboveThem) {
  const GridMap map = GridMap::warehouse(16, 11);
  EXPECT_EQ(map.home_cells().size(), 16U);
  for (const Cell& cell : map.home_cells()) {
    EXPECT_EQ(cell.y, 10);
  }
  for (const Cell& cell : map.drop_cells()) {
    EXPECT_EQ(cell.y, 9);
  }
}

TEST(GridMapWarehouse, PickCellsTouchAShelf) {
  const GridMap map = GridMap::warehouse(16, 11);
  const auto picks = map.pick_cells();
  EXPECT_FALSE(picks.empty());
  for (const Cell& cell : picks) {
    EXPECT_LT(cell.y, 9);
    EXPECT_TRUE(map.is_free(cell));
  }
}

}  // namespace
}  // namespace fleetsim
