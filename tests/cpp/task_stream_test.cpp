#include <gtest/gtest.h>

#include <vector>

#include "fleetsim/task_stream.hpp"

namespace fleetsim {
namespace {

std::vector<Task> collect(TaskStream& stream, Tick ticks) {
  std::vector<Task> tasks;
  for (Tick now = 0; now < ticks; ++now) {
    if (auto task = stream.arrival(now)) {
      tasks.push_back(*task);
    }
  }
  return tasks;
}

TEST(TaskStream, EmitsOneTaskPerInterval) {
  const GridMap map = GridMap::warehouse(16, 11);
  TaskStream stream(map, 5, 4);
  EXPECT_EQ(collect(stream, 40).size(), 10U);
}

TEST(TaskStream, SameSeedGivesSameTasks) {
  const GridMap map = GridMap::warehouse(16, 11);
  TaskStream first(map, 5, 4);
  TaskStream second(map, 5, 4);
  EXPECT_EQ(collect(first, 80), collect(second, 80));
}

TEST(TaskStream, DifferentSeedsGiveDifferentTasks) {
  const GridMap map = GridMap::warehouse(16, 11);
  TaskStream first(map, 5, 4);
  TaskStream second(map, 6, 4);
  EXPECT_NE(collect(first, 80), collect(second, 80));
}

TEST(TaskStream, PickupsAreShelfAdjacentAndDropoffsAreDropCells) {
  const GridMap map = GridMap::warehouse(16, 11);
  TaskStream stream(map, 9, 1);
  for (const Task& task : collect(stream, 50)) {
    EXPECT_TRUE(map.is_free(task.pickup));
    EXPECT_LT(task.pickup.y, 9);
    EXPECT_EQ(task.dropoff.y, 9);
  }
}

TEST(TaskStream, TaskIdsAreSequential) {
  const GridMap map = GridMap::warehouse(16, 11);
  TaskStream stream(map, 5, 2);
  const auto tasks = collect(stream, 10);
  for (std::size_t index = 0; index < tasks.size(); ++index) {
    EXPECT_EQ(tasks[index].id, static_cast<TaskId>(index));
  }
}

TEST(TaskStream, EmptyMapProducesNoTasks) {
  const auto map = GridMap::parse("#.\n");
  ASSERT_TRUE(map.has_value());
  TaskStream stream(*map, 1, 1);
  EXPECT_TRUE(collect(stream, 5).empty());
}

}  // namespace
}  // namespace fleetsim
