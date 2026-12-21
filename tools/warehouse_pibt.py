import sys
from time import perf_counter

from warehouse_sources import ROOT

sys.path.insert(0, str(ROOT / "lib"))
import numpy as np
from pypibt import PIBT


def main() -> None:
    if np.__version__ != "2.2.6":
        raise ValueError("expected NumPy 2.2.6")
    _, height, count, _, _ = input().split()
    grid = np.array([[c == "." for c in input()] for _ in range(int(height))])
    starts, goals = [], []
    for _ in range(int(count)):
        x, y, gx, gy, _ = map(int, input().split())
        starts.append((y, x))
        goals.append((gy, gx))
    start = perf_counter()
    configs = PIBT(grid, starts, goals, seed=0).run(max_timestep=512)
    ms = (perf_counter() - start) * 1000
    if configs[0] != starts:
        raise ValueError("incorrect starts")
    print("-", ms, count)
    for path in zip(*configs[1:], strict=True):
        print(len(path), " ".join(f"{x} {y}" for y, x in path))


if __name__ == "__main__":
    main()
