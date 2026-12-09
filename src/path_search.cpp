#include "fleetsim/path_search.hpp"

#include <algorithm>
#include <array>
#include <cstddef>
#include <map>
#include <queue>
#include <utility>

namespace fleetsim {

namespace {

using StateKey = std::array<int, 3>;

struct Node {
  int priority;
  Tick time;
  Cell cell;
};

struct LowerPriorityFirst {
  bool operator()(const Node& a, const Node& b) const {
    if (a.priority != b.priority) {
      return a.priority > b.priority;
    }
    return a.time < b.time;
  }
};

std::size_t cell_index(const GridMap& map, const Cell& cell) {
  return static_cast<std::size_t>(cell.y) * static_cast<std::size_t>(map.width()) +
         static_cast<std::size_t>(cell.x);
}

bool is_passable(const SearchWorld& world, const Cell& cell, const Cell& start) {
  return world.map.is_free(cell) && (cell == start || !world.blocked.contains(cell));
}

std::vector<int> distance_field(const SearchWorld& world, const Cell& goal, const Cell& start) {
  const GridMap& map = world.map;
  std::vector<int> distance(static_cast<std::size_t>(map.width()) *
                                static_cast<std::size_t>(map.height()),
                            -1);
  if (!is_passable(world, goal, start)) {
    return distance;
  }
  std::queue<Cell> frontier;
  distance[cell_index(map, goal)] = 0;
  frontier.push(goal);
  while (!frontier.empty()) {
    const Cell current = frontier.front();
    frontier.pop();
    for (const Cell& delta : kNeighborOffsets) {
      const Cell next = offset_cell(current, delta);
      if (is_passable(world, next, start) && distance[cell_index(map, next)] < 0) {
        distance[cell_index(map, next)] = distance[cell_index(map, current)] + 1;
        frontier.push(next);
      }
    }
  }
  return distance;
}

class SpaceTimeSearch {
 public:
  SpaceTimeSearch(const SearchWorld& world, const SearchRequest& request,
                  const SearchLimits& limits, std::vector<int> distance)
      : world_(world), request_(request), limits_(limits), distance_(std::move(distance)) {}

  SearchResult run() {
    SearchResult result;
    open_.push(Node{heuristic(request_.start), request_.start_time, request_.start});
    while (!open_.empty()) {
      const Node node = open_.top();
      open_.pop();
      const StateKey key{node.cell.x, node.cell.y, node.time};
      if (!closed_.insert(key).second) {
        continue;
      }
      if (is_goal(node.cell, node.time)) {
        result.path = reconstruct(key);
        break;
      }
      if (++expansions_ > limits_.max_expansions) {
        break;
      }
      if (node.time - request_.start_time < limits_.horizon) {
        expand(node);
      }
    }
    result.expansions = expansions_;
    return result;
  }

 private:
  int heuristic(const Cell& cell) const { return distance_[cell_index(world_.map, cell)]; }

  bool is_goal(const Cell& cell, Tick time) const {
    return cell == request_.goal && world_.reservations.is_free_from(cell, time);
  }

  bool can_move(const Cell& from, const Cell& to, Tick depart_time) const {
    const ReservationTable& reservations = world_.reservations;
    if (reservations.is_vertex_taken(to, depart_time + 1)) {
      return false;
    }
    if (from == to) {
      return true;
    }
    return world_.map.is_free(to) && !world_.blocked.contains(to) && heuristic(to) >= 0 &&
           !reservations.is_swap_taken(from, to, depart_time);
  }

  void expand(const Node& node) {
    try_push(node, node.cell);
    for (const Cell& delta : kNeighborOffsets) {
      const Cell next = offset_cell(node.cell, delta);
      if (world_.map.in_bounds(next)) {
        try_push(node, next);
      }
    }
  }

  void try_push(const Node& from, const Cell& to) {
    if (!can_move(from.cell, to, from.time)) {
      return;
    }
    const Tick arrival = from.time + 1;
    const StateKey key{to.x, to.y, arrival};
    if (closed_.contains(key)) {
      return;
    }
    parent_.emplace(key, StateKey{from.cell.x, from.cell.y, from.time});
    open_.push(Node{(arrival - request_.start_time) + heuristic(to), arrival, to});
  }

  std::vector<Cell> reconstruct(StateKey last) const {
    const StateKey first{request_.start.x, request_.start.y, request_.start_time};
    std::vector<Cell> path;
    while (last != first) {
      path.push_back(Cell{last[0], last[1]});
      last = parent_.at(last);
    }
    std::reverse(path.begin(), path.end());
    return path;
  }

  const SearchWorld& world_;
  const SearchRequest& request_;
  const SearchLimits& limits_;
  std::vector<int> distance_;
  std::priority_queue<Node, std::vector<Node>, LowerPriorityFirst> open_;
  std::set<StateKey> closed_;
  std::map<StateKey, StateKey> parent_;
  int expansions_{0};
};

}  // namespace

SearchResult find_path(const SearchWorld& world, const SearchRequest& request,
                       const SearchLimits& limits) {
  if (!world.map.is_free(request.start) || !world.map.is_free(request.goal)) {
    return SearchResult{};
  }
  if (world.reservations.is_parked(request.goal)) {
    return SearchResult{};
  }
  std::vector<int> distance = distance_field(world, request.goal, request.start);
  if (distance[cell_index(world.map, request.start)] < 0) {
    return SearchResult{};
  }
  return SpaceTimeSearch(world, request, limits, std::move(distance)).run();
}

}  // namespace fleetsim
