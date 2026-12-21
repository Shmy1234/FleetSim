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
  Tick until;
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
    open_.push(Node{priority(request_.start_time, request_.start), request_.start_time,
                    request_.start,
                    free_until(request_.start, request_.start_time)});
    while (!open_.empty()) {
      const Node node = open_.top();
      open_.pop();
      const StateKey key{node.cell.x, node.cell.y, node.time};
      const StateKey interval{node.cell.x, node.cell.y, node.until};
      if (dominated(interval, node.time)) {
        continue;
      }
      closed_[interval] = node.time;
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

  Tick free_until(Cell cell, Tick arrival) const {
    return world_.reservations.free_until(cell, arrival, request_.start_time + limits_.horizon);
  }

  void expand(const Node& node) {
    for (const Cell& delta : kNeighborOffsets) {
      const Cell next = offset_cell(node.cell, delta);
      if (world_.map.is_free(next) && !world_.blocked.contains(next) && heuristic(next) >= 0) {
        visit_intervals(node, next);
      }
    }
  }

  bool dominated(const StateKey& interval, Tick arrival) const {
    const auto found = closed_.find(interval);
    return found != closed_.end() && found->second <= arrival;
  }

  int priority(Tick arrival, Cell cell) const {
    const auto budget = static_cast<std::size_t>(std::max(0, limits_.max_expansions));
    const int weight = distance_.size() > budget ? 10 : 1;
    return arrival - request_.start_time + weight * heuristic(cell);
  }

  void visit_intervals(const Node& from, Cell to) {
    const Tick latest = std::min(from.until + 1, request_.start_time + limits_.horizon);
    for (Tick arrival = from.time + 1; arrival <= latest; ++arrival) {
      const Tick until = free_until(to, arrival);
      if (until < arrival || world_.reservations.is_swap_taken(from.cell, to, arrival - 1)) {
        continue;
      }
      const StateKey key{to.x, to.y, arrival};
      if (!dominated({to.x, to.y, until}, arrival) &&
          parent_.emplace(key, StateKey{from.cell.x, from.cell.y, from.time}).second) {
        open_.push(Node{priority(arrival, to), arrival, to, until});
      }
      arrival = until;
    }
  }

  std::vector<Cell> reconstruct(StateKey last) const {
    const StateKey first{request_.start.x, request_.start.y, request_.start_time};
    std::vector<Cell> path;
    while (last != first) {
      path.push_back(Cell{last[0], last[1]});
      const Tick arrival = last[2];
      last = parent_.at(last);
      const auto waits = static_cast<std::size_t>(arrival - last[2] - 1);
      path.insert(path.end(), waits, Cell{last[0], last[1]});
    }
    std::reverse(path.begin(), path.end());
    return path;
  }

  const SearchWorld& world_;
  const SearchRequest& request_;
  const SearchLimits& limits_;
  std::vector<int> distance_;
  std::priority_queue<Node, std::vector<Node>, LowerPriorityFirst> open_;
  std::map<StateKey, Tick> closed_;
  std::map<StateKey, StateKey> parent_;
  int expansions_{0};
};

}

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

}
