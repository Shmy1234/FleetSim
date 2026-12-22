import json
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
import zipfile
from pathlib import Path


def check(base, path, status=200, body=None, **headers):
    request = urllib.request.Request(base + path, body, {"Content-Type": "application/json", **headers})
    try:
        response = urllib.request.urlopen(request, timeout=65)
    except urllib.error.HTTPError as error:
        response = error
    with response:
        if response.status != status:
            raise RuntimeError((path, response.status, status))
        return response.read()


def exercise(base, engine):
    oracle = engine.parent / "independent trace.json"
    subprocess.run([str(engine), "--planner", "global", "--robots", "8", "--ticks", "400",
                    "--failures", "10", "--seed", "1", "--block", "0,7,40,100",
                    "--trace", str(oracle)], check=True, timeout=60)
    subprocess.run(["node", "tools/replay-smoke.mjs", base, str(engine), str(oracle)],
                   check=True, timeout=30)
    html = check(base, "/").decode()
    for asset in html.split('"'):
        if asset.startswith("./assets/"):
            check(base, asset[1:])
    manifest = json.loads(check(base, "/data/manifest.json"))
    for item in manifest["traces"]:
        json.loads(check(base, "/data/" + item["file"]))
    json.loads(check(base, "/data/bench.json"))
    check(base, "/start.mjs", 404)
    check(base, "/", 403, Host="example.org")
    check(base, "/api/run", 403, b"{}", Origin="https://example.org")
    check(base, "/api/run", 405)
    check(base, "/api/run", 400, b"{")
    check(base, "/api/run", 413, b"x" * 4097)
    block = dict(x=1, y=1, start=40, duration=100)
    scenario = dict(planner="local", seed=4, blocks=[block])
    check(base, "/api/run", 400, json.dumps(scenario).encode())
    block.update(x=0, y=7)
    for planner in ["local", "global"]:
        scenario["planner"] = planner
        trace = json.loads(check(base, "/api/run", 200, json.dumps(scenario).encode()))
        frames = trace["frames"]
        assert len(frames) == 401 and trace["planner"] == planner
        assert any(f["cell"] == [0, 7] and f["start"] == 40 and f["duration"] == 100
                   for f in trace["failures"] if f["kind"] == "blocked_aisle")
        previous = []
        for frame in frames:
            cells = [tuple(robot["p"]) for robot in frame["robots"]]
            assert len(set(cells)) == len(cells) == 8
            moves = set(zip(previous, cells))
            assert not any(a != b and (b, a) in moves for a, b in moves)
            assert ([0, 7] in frame["blocked"]) == (41 <= frame["t"] <= 140)
            if 40 <= frame["t"] < 140:
                assert (0, 7) not in cells
            assert not set(cells).intersection(map(tuple, frame["blocked"]))
            assert frame["collisions"] == 0
            previous = cells
        assert frames[139]["replanned"] > frames[39]["replanned"]
        assert frames[-1]["deadlocks"] == 0
        print(planner, len(frames), "frames, no collisions, deadlocks", frames[-1]["deadlocks"])


with tempfile.TemporaryDirectory(prefix="FleetSim smoke ") as folder:
    with zipfile.ZipFile(sys.argv[1]) as archive:
        archive.extractall(folder)
    engine, = Path(folder).glob("fleetsim_cli*")
    engine.chmod(0o755)
    launch = """import { server } from './start.mjs';
                process.stdin.resume().on('end', () => server.close());"""
    with subprocess.Popen(["node", "--input-type=module", "-e", launch], stdin=subprocess.PIPE,
                          cwd=folder, stdout=subprocess.PIPE, text=True) as server:
        try:
            base = server.stdout.readline().strip()
            exercise(base, engine)
            engine.rename(engine.with_suffix(".disabled"))
            check(base, "/api/run", 503, b'{"planner":"local","seed":4,"blocks":[]}')
            check(base, "/")
            engine.with_suffix(".disabled").rename(engine)
            check(base, "/api/run", 200, b'{"planner":"local","seed":4,"blocks":[]}')
        finally:
            server.stdin.close()
            if server.wait() != 0:
                raise RuntimeError("Packaged server failed during shutdown")
