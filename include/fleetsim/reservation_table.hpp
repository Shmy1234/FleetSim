#pragma once

#include <array>
#include <map>
#include <set>
#include <vector>

#include "fleetsim/types.hpp"

namespace fleetsim {

class ReservationTable {
 public:
  void reserve_path(const Cell& start, const std::vector<Cell>& steps, Tick start_time);
  void reserve_parked(const Cell& cell, Tick from_time);

  bool is_vertex_taken(const Cell& cell, Tick time) const;
  Tick free_until(const Cell& cell, Tick from, Tick horizon) const;
  bool is_swap_taken(const Cell& from, const Cell& to, Tick time) const;
  bool is_parked(const Cell& cell) const;
  bool is_free_from(const Cell& cell, Tick time) const;

 private:
  void reserve_vertex(const Cell& cell, Tick time);

  std::set<std::array<int, 3>> vertices_;
  std::set<std::array<int, 5>> edges_;
  std::map<Cell, Tick> parked_;
  std::map<Cell, Tick> last_vertex_time_;
};

}
