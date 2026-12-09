#include <gtest/gtest.h>

#include "fleetsim/reservation_table.hpp"

namespace fleetsim {
namespace {

TEST(ReservationTable, PathReservesEachVertexAtItsTime) {
  ReservationTable table;
  table.reserve_path(Cell{0, 0}, {Cell{1, 0}, Cell{2, 0}}, 5);
  EXPECT_TRUE(table.is_vertex_taken(Cell{0, 0}, 5));
  EXPECT_TRUE(table.is_vertex_taken(Cell{1, 0}, 6));
  EXPECT_TRUE(table.is_vertex_taken(Cell{2, 0}, 7));
  EXPECT_FALSE(table.is_vertex_taken(Cell{1, 0}, 7));
}

TEST(ReservationTable, PathReservesSwapEdgeInOppositeDirection) {
  ReservationTable table;
  table.reserve_path(Cell{1, 0}, {Cell{0, 0}}, 3);
  EXPECT_TRUE(table.is_swap_taken(Cell{0, 0}, Cell{1, 0}, 3));
  EXPECT_FALSE(table.is_swap_taken(Cell{1, 0}, Cell{0, 0}, 3));
  EXPECT_FALSE(table.is_swap_taken(Cell{0, 0}, Cell{1, 0}, 4));
}

TEST(ReservationTable, ParkedCellIsTakenFromItsStartOnward) {
  ReservationTable table;
  table.reserve_parked(Cell{4, 4}, 10);
  EXPECT_FALSE(table.is_vertex_taken(Cell{4, 4}, 9));
  EXPECT_TRUE(table.is_vertex_taken(Cell{4, 4}, 10));
  EXPECT_TRUE(table.is_vertex_taken(Cell{4, 4}, 500));
  EXPECT_TRUE(table.is_parked(Cell{4, 4}));
}

TEST(ReservationTable, FreeFromRequiresNoLaterReservation) {
  ReservationTable table;
  table.reserve_path(Cell{0, 0}, {Cell{1, 0}, Cell{2, 0}}, 0);
  EXPECT_FALSE(table.is_free_from(Cell{2, 0}, 2));
  EXPECT_TRUE(table.is_free_from(Cell{2, 0}, 3));
  EXPECT_TRUE(table.is_free_from(Cell{9, 9}, 0));
}

TEST(ReservationTable, ParkedCellIsNeverFree) {
  ReservationTable table;
  table.reserve_parked(Cell{1, 1}, 50);
  EXPECT_FALSE(table.is_free_from(Cell{1, 1}, 0));
}

}  // namespace
}  // namespace fleetsim
