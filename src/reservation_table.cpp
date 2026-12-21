#include "fleetsim/reservation_table.hpp"

#include <algorithm>

namespace fleetsim {

void ReservationTable::reserve_vertex(const Cell& cell, Tick time) {
  vertices_.insert(std::array<int, 3>{cell.x, cell.y, time});
  const auto found = last_vertex_time_.find(cell);
  if (found == last_vertex_time_.end()) {
    last_vertex_time_.emplace(cell, time);
  } else {
    found->second = std::max(found->second, time);
  }
}

void ReservationTable::reserve_path(const Cell& start, const std::vector<Cell>& steps,
                                    Tick start_time) {
  reserve_vertex(start, start_time);
  Cell previous = start;
  Tick time = start_time;
  for (const Cell& step : steps) {
    edges_.insert(std::array<int, 5>{previous.x, previous.y, step.x, step.y, time});
    ++time;
    reserve_vertex(step, time);
    previous = step;
  }
}

void ReservationTable::reserve_parked(const Cell& cell, Tick from_time) {
  const auto found = parked_.find(cell);
  if (found == parked_.end()) {
    parked_.emplace(cell, from_time);
  } else {
    found->second = std::min(found->second, from_time);
  }
}

bool ReservationTable::is_vertex_taken(const Cell& cell, Tick time) const {
  if (vertices_.contains({cell.x, cell.y, time})) {
    return true;
  }
  const auto parked = parked_.find(cell);
  return parked != parked_.end() && parked->second <= time;
}

Tick ReservationTable::free_until(const Cell& cell, Tick from, Tick horizon) const {
  const auto parked = parked_.find(cell);
  if (parked != parked_.end()) {
    horizon = std::min(horizon, parked->second - 1);
  }
  const auto next = vertices_.lower_bound({cell.x, cell.y, from});
  if (next != vertices_.end() && (*next)[0] == cell.x && (*next)[1] == cell.y) {
    horizon = std::min(horizon, (*next)[2] - 1);
  }
  return horizon;
}

bool ReservationTable::is_swap_taken(const Cell& from, const Cell& to, Tick time) const {
  return edges_.contains({to.x, to.y, from.x, from.y, time});
}

bool ReservationTable::is_parked(const Cell& cell) const { return parked_.contains(cell); }

bool ReservationTable::is_free_from(const Cell& cell, Tick time) const {
  if (is_parked(cell)) {
    return false;
  }
  const auto last = last_vertex_time_.find(cell);
  return last == last_vertex_time_.end() || last->second < time;
}

}
