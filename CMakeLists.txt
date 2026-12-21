cmake_minimum_required(VERSION 3.20)
project(fleetsim LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

option(FLEETSIM_WERROR "Treat compiler warnings as errors" OFF)
option(FLEETSIM_BUILD_TESTS "Build the test suite" ON)

function(fleetsim_warnings target)
  if(CMAKE_CXX_COMPILER_ID MATCHES "GNU|Clang")
    target_compile_options(${target} PRIVATE
      -Wall -Wextra -Wpedantic -Wconversion -Wshadow -Wnon-virtual-dtor)
    if(FLEETSIM_WERROR)
      target_compile_options(${target} PRIVATE -Werror)
    endif()
  endif()
endfunction()

file(GLOB FLEETSIM_SOURCES CONFIGURE_DEPENDS ${CMAKE_SOURCE_DIR}/src/*.cpp)
add_library(fleetsim_core STATIC ${FLEETSIM_SOURCES})
target_include_directories(fleetsim_core PUBLIC include)
fleetsim_warnings(fleetsim_core)

add_executable(fleetsim_cli app/main.cpp)
target_link_libraries(fleetsim_cli PRIVATE fleetsim_core)
fleetsim_warnings(fleetsim_cli)

add_executable(fleetsim_bench app/bench.cpp)
target_link_libraries(fleetsim_bench PRIVATE fleetsim_core)
fleetsim_warnings(fleetsim_bench)

add_executable(fleetsim_mapf app/mapf.cpp)
target_link_libraries(fleetsim_mapf PRIVATE fleetsim_core)
fleetsim_warnings(fleetsim_mapf)

if(FLEETSIM_BUILD_TESTS)
  enable_testing()
  find_package(Python3 3.11 REQUIRED COMPONENTS Interpreter)
  add_test(NAME warehouse_contract
    COMMAND ${Python3_EXECUTABLE} ${CMAKE_SOURCE_DIR}/tools/test_warehouse.py
            $<TARGET_FILE:fleetsim_mapf>)
  include(FetchContent)
  FetchContent_Declare(googletest
    GIT_REPOSITORY https://github.com/google/googletest.git
    GIT_TAG v1.15.2
    GIT_SHALLOW TRUE)
  set(INSTALL_GTEST OFF CACHE BOOL "" FORCE)
  FetchContent_MakeAvailable(googletest)

  file(GLOB FLEETSIM_TEST_SOURCES CONFIGURE_DEPENDS ${CMAKE_SOURCE_DIR}/tests/cpp/*.cpp)
  add_executable(fleetsim_tests ${FLEETSIM_TEST_SOURCES})
  target_link_libraries(fleetsim_tests PRIVATE fleetsim_core GTest::gtest_main)
  fleetsim_warnings(fleetsim_tests)
  include(GoogleTest)
  gtest_discover_tests(fleetsim_tests)

  add_test(NAME cli_end_to_end
    COMMAND fleetsim_cli --planner local --robots 6 --ticks 300 --seed 7 --failures 6)
  set_tests_properties(cli_end_to_end PROPERTIES
    PASS_REGULAR_EXPRESSION "\"vertex_collisions\": 0")

  add_test(NAME cli_writes_trace
    COMMAND fleetsim_cli --ticks 40 --failures 2 --trace ${CMAKE_BINARY_DIR}/trace-smoke.json)

  add_test(NAME bench_smoke
    COMMAND fleetsim_bench --seeds 1 --ticks 60 --failures 2)
  set_tests_properties(bench_smoke PROPERTIES PASS_REGULAR_EXPRESSION "\"planner\":\"global\"")
endif()
