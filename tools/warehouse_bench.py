import json
import sys
from pathlib import Path

from warehouse import Case, parse, run
from warehouse_sources import LARGE, NAME, read

TIMEOUT = 10


def repair_status(initial: str) -> str:
    if initial == "solved":
        return "recovery"
    if initial in {"conflict", "incomplete"}:
        return "diagnostic"
    return "unavailable"


def control() -> Case:
    version, *entries = read(LARGE + "-random-1.scen").splitlines()
    shortest = sorted(entries, key=lambda line: float(line.split()[-1]))[:100]
    return parse(read(LARGE + ".map"), "\n".join([version, *shortest]), LARGE + ".map", 100)


def measure(engine: str, case: Case, scenario: int, name: str, short: bool = False) -> None:
    fault = (170, 70) if name == LARGE else (81 - scenario, 31)
    closed = case.close((273, 22) if short else fault)
    pibt = [sys.executable, str(Path(__file__).with_name("warehouse_pibt.py"))]
    clean, paths = run([engine], case, "global", [], TIMEOUT)

    def emit(mode: str, problem: Case, result: dict) -> None:
        if short:
            result["control"] = "shortest100"
        if mode == "local":
            result["repair"] = repair_status(clean["status"])
        print(json.dumps(dict(map=name, scenario=scenario, agents=len(case.starts),
                              planner=mode,
                              closure=None if problem is case else problem.fault,
                              timeout_s=TIMEOUT, **result)), flush=True)

    emit("global", case, clean)
    for mode in ("local", "global"):
        if mode == "local" and not paths:
            emit(mode, closed, dict(status="no_initial_paths"))
            continue
        result, _ = run([engine], closed, mode, paths if mode == "local" else [], TIMEOUT)
        emit(mode, closed, result)
    for problem in (case, closed):
        result, _ = run(pibt, problem, "pibt", [], TIMEOUT)
        emit("pibt", problem, result)


if __name__ == "__main__":
    for size in (100, 250, 500, 1000):
        for index in (1, 2):
            instance = parse(read(NAME + ".map"), read(f"{NAME}-random-{index}.scen"),
                             NAME + ".map", size)
            measure(str(Path(sys.argv[1]).resolve()), instance, index, NAME)
    large = parse(read(LARGE + ".map"), read(LARGE + "-random-1.scen"), LARGE + ".map", 100)
    measure(str(Path(sys.argv[1]).resolve()), large, 1, LARGE)
    measure(str(Path(sys.argv[1]).resolve()), control(), 1, LARGE, short=True)
