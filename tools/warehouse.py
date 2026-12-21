import subprocess
from collections import Counter
from dataclasses import dataclass, replace
from time import perf_counter

Cell = tuple[int, int]
Paths = list[list[Cell]]


@dataclass
class Case:
    rows: list[str]
    starts: list[Cell]
    goals: list[Cell]
    fault: Cell = (-1, -1)

    def free(self, cell: Cell) -> bool:
        x, y = cell
        return 0 <= y < len(self.rows) and 0 <= x < len(self.rows[y]) and self.rows[y][x] == "."

    def close(self, cell: Cell) -> "Case":
        if not self.free(cell) or cell in self.starts or cell in self.goals:
            raise ValueError("invalid closure")
        x, y = cell
        rows = self.rows.copy()
        rows[y] = rows[y][:x] + "#" + rows[y][x + 1:]
        return replace(self, rows=rows, fault=cell)


def parse(grid: str, scenario: str, name: str, n: int) -> Case:
    kind, height, width, marker, *rows = grid.splitlines()
    w, h = len(rows[0]), len(rows)
    if (kind, height, width, marker) != ("type octile", f"height {h}", f"width {w}", "map"):
        raise ValueError("map dimensions")
    if any(len(row) != w or set(row) - set(".T@") for row in rows):
        raise ValueError("map cells")
    case = Case([row.replace("T", "#").replace("@", "#") for row in rows], [], [])
    version, *entries = scenario.splitlines()
    if version != "version 1" or not 1 <= n <= min(1000, len(entries)):
        raise ValueError("scenario header or size")
    for line in entries[:n]:
        _, file, sx, sy, x, y, gx, gy, _ = line.split()
        if (file, int(sx), int(sy)) != (name, w, h):
            raise ValueError("scenario map")
        case.starts.append((int(x), int(y)))
        case.goals.append((int(gx), int(gy)))
    for cells in (case.starts, case.goals):
        if len(set(cells)) != n or not all(map(case.free, cells)):
            raise ValueError("invalid endpoints")
    return case


def audit(case: Case, paths: Paths) -> dict:
    if len(paths) != len(case.starts) or any(len(path) > 512 for path in paths):
        raise ValueError("path shape")
    previous = case.starts
    vertex = swaps = stalls = idle = makespan = 0
    for tick in range(max(map(len, paths))):
        current = [p[tick] if tick < len(p) else old for p, old in zip(paths, previous)]
        edges = Counter(zip(previous, current))
        for (x, y), (a, b) in edges:
            if not case.free((a, b)) or abs(x - a) + abs(y - b) > 1:
                raise ValueError("illegal step")
        vertex += sum(v * (v - 1) // 2 for v in Counter(current).values())
        swaps += sum(v * edges[b, a] for (a, b), v in edges.items() if a < b)
        idle = idle + 1 if previous == current and current != case.goals else 0
        stalls += int(idle == 20)
        if previous != case.goals:
            makespan = tick + 1
        previous = current
    completed = sum(a == b for a, b in zip(previous, case.goals))
    status = "solved" if previous == case.goals else "incomplete"
    if vertex or swaps:
        status = "conflict"
    return dict(status=status, completed=completed, vertex=vertex, swaps=swaps, stalls=stalls,
                makespan=makespan if status == "solved" else None)


def encode(case: Case, mode: str, prior: Paths) -> str:
    x, y = case.fault
    lines = [f"{mode} {len(case.rows)} {len(case.starts)} {x} {y}", *case.rows]
    for i, ((a, b), (c, d)) in enumerate(zip(case.starts, case.goals)):
        path = prior[i] if prior else []
        lines.append(f"{a} {b} {c} {d} {len(path)} " + " ".join(f"{u} {v}" for u, v in path))
    return "\n".join(lines) + "\n"


def decode(output: str) -> tuple[dict, Paths]:
    header, *lines = output.splitlines()
    expansions, ms, selected = header.split()
    paths = []
    for line in lines:
        count, *values = map(int, line.split())
        if len(values) != 2 * count:
            raise ValueError("route length")
        paths.append(list(zip(values[::2], values[1::2])))
    return dict(expansions=None if expansions == "-" else int(expansions),
                planner_ms=float(ms), selected=int(selected)), paths


def run(command: list[str], case: Case, mode: str, prior: Paths, timeout: int) -> tuple[dict, Paths]:
    payload = encode(case, mode, prior)
    result = dict.fromkeys(("completed", "vertex", "swaps", "stalls", "makespan",
                            "expansions", "planner_ms", "selected"))
    start = perf_counter()
    try:
        proc = subprocess.run(command, input=payload, capture_output=True, text=True,
                              timeout=timeout, check=True)
        result["wall_ms"] = (perf_counter() - start) * 1000
        if result["wall_ms"] > timeout * 1000:
            return dict(result, status="timeout"), []
        metrics, paths = decode(proc.stdout)
        result.update(metrics)
        return {**result, **audit(case, paths)}, paths
    except subprocess.TimeoutExpired:
        result.update(status="timeout")
    except subprocess.CalledProcessError as exc:
        result.update(status="error", detail=exc.stderr[-400:] or str(exc))
    except ValueError as exc:
        result.update(status="invalid", detail=str(exc))
    result.setdefault("wall_ms", (perf_counter() - start) * 1000)
    return result, []
