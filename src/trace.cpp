#include "fleetsim/trace.hpp"

#include <cstddef>
#include <sstream>

namespace fleetsim {

namespace {

const char* mode_name(RobotMode mode) {
  switch (mode) {
    case RobotMode::ToPickup:
      return "to_pickup";
    case RobotMode::ToDropoff:
      return "to_dropoff";
    case RobotMode::Returning:
      return "returning";
    case RobotMode::Idle:
      return "idle";
  }
  return "idle";
}

const char* failure_name(FailureKind kind) {
  switch (kind) {
    case FailureKind::RobotBreakdown:
      return "breakdown";
    case FailureKind::BlockedAisle:
      return "blocked_aisle";
    case FailureKind::SlowedRobot:
      return "slowed";
  }
  return "breakdown";
}

void write_cell(std::ostringstream& out, const Cell& cell) {
  out << '[' << cell.x << ',' << cell.y << ']';
}

void write_walls(std::ostringstream& out, const GridMap& map) {
  out << "\"walls\":[";
  bool first = true;
  for (int y = 0; y < map.height(); ++y) {
    for (int x = 0; x < map.width(); ++x) {
      if (!map.is_free(Cell{x, y})) {
        out << (first ? "" : ",");
        write_cell(out, Cell{x, y});
        first = false;
      }
    }
  }
  out << ']';
}

void write_failures(std::ostringstream& out, const std::vector<Failure>& failures) {
  out << "\"failures\":[";
  for (std::size_t index = 0; index < failures.size(); ++index) {
    const Failure& failure = failures[index];
    out << (index == 0 ? "" : ",") << "{\"kind\":\"" << failure_name(failure.kind)
        << "\",\"start\":" << failure.start << ",\"duration\":" << failure.duration
        << ",\"robot\":" << failure.robot << ",\"cell\":";
    write_cell(out, failure.cell);
    out << '}';
  }
  out << ']';
}

void write_robot(std::ostringstream& out, const RobotFrame& robot) {
  out << "{\"p\":";
  write_cell(out, robot.position);
  out << ",\"m\":\"" << mode_name(robot.mode) << "\",\"b\":" << (robot.broken ? 1 : 0)
      << ",\"s\":" << (robot.slowed ? 1 : 0) << ",\"g\":";
  if (robot.goal) {
    write_cell(out, *robot.goal);
  } else {
    out << "null";
  }
  out << '}';
}

void write_frame(std::ostringstream& out, const Frame& frame) {
  const Metrics& metrics = frame.metrics;
  out << "{\"t\":" << frame.tick << ",\"robots\":[";
  for (std::size_t index = 0; index < frame.robots.size(); ++index) {
    out << (index == 0 ? "" : ",");
    write_robot(out, frame.robots[index]);
  }
  out << "],\"blocked\":[";
  for (std::size_t index = 0; index < frame.blocked.size(); ++index) {
    out << (index == 0 ? "" : ",");
    write_cell(out, frame.blocked[index]);
  }
  out << "],\"completed\":" << metrics.tasks_completed << ",\"deadlocks\":" << metrics.deadlocks
      << ",\"replanned\":" << metrics.robots_replanned
      << ",\"collisions\":" << metrics.vertex_collisions + metrics.edge_collisions
      << ",\"expansions\":" << metrics.search_expansions << '}';
}

}

Frame capture_frame(const Simulation& simulation) {
  Frame frame;
  frame.tick = simulation.now();
  for (const Robot& robot : simulation.fleet()) {
    frame.robots.push_back(RobotFrame{robot.position, robot.mode,
                                      is_broken(robot, simulation.now()),
                                      is_slowed(robot, simulation.now()), goal_of(robot)});
  }
  frame.blocked.assign(simulation.blocked_cells().begin(), simulation.blocked_cells().end());
  frame.metrics = simulation.metrics();
  return frame;
}

std::string trace_json(const GridMap& map, const TraceRun& run, const std::vector<Frame>& frames) {
  std::ostringstream out;
  out << "{\"label\":\"simulated\",\"planner\":\"" << run.planner << "\",\"seed\":" << run.seed
      << ",\"width\":" << map.width() << ",\"height\":" << map.height() << ',';
  write_walls(out, map);
  out << ',';
  write_failures(out, run.failures);
  out << ",\"frames\":[";
  for (std::size_t index = 0; index < frames.size(); ++index) {
    out << (index == 0 ? "" : ",\n");
    write_frame(out, frames[index]);
  }
  out << "]}\n";
  return out.str();
}

}
