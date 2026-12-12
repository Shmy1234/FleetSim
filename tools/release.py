import hashlib
import json
import os
import subprocess
import sys
import zipfile
from pathlib import Path

os.chdir(Path(__file__).resolve().parents[1])
os.environ["CMAKE_BUILD_PARALLEL_LEVEL"] = "1"
subprocess.run(["node", "tools/demo.mjs", "--no-serve"], check=True)
subprocess.run(["node", "node_modules/vite/bin/vite.js", "build"], check=True)
engine = "fleetsim_cli.exe" if os.name == "nt" else "fleetsim_cli"
binary = Path("build/demo/Release", engine)
if not binary.exists():
    binary = Path("build/demo", engine)
files = {"LICENSE": Path("LICENSE").read_bytes(), engine: binary.read_bytes(),
         "README.md": Path("docs/distribution.md").read_bytes()}
for name in ["start.mjs", "simApi.mjs"]:
    files[name] = Path("tools", name).read_bytes()
for package in ["react", "react-dom", "scheduler"]:
    files[f"notices/{package}.txt"] = Path("node_modules", package, "LICENSE").read_bytes()
web = ["index.html", "data/manifest.json", "data/bench.json",
       "data/trace-local-1.json", "data/trace-global-1.json"]
for pattern in ["index-*.css", "index-*.js"]:
    asset, = Path("dist/assets").glob(pattern)
    web.append("assets/" + asset.name)
files["files.json"] = json.dumps(web).encode()
for name in web:
    files["web/" + name] = Path("dist", name).read_bytes()
output = Path("artifacts/release", f"FleetSim-{sys.platform}.zip")
output.parent.mkdir(parents=True, exist_ok=True)
stage = output.with_suffix(".partial")
with zipfile.ZipFile(stage, "w") as archive:
    for name, data in sorted(files.items()):
        info = zipfile.ZipInfo(name)
        info.create_system = 3
        info.external_attr = (0o100755 if name == engine else 0o100644) << 16
        archive.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED)
subprocess.run([sys.executable, "-B", "tools/smoke.py", stage], check=True)
stage.replace(output)
digest = hashlib.sha256(output.read_bytes()).hexdigest()
output.with_suffix(".zip.sha256").write_text(f"{digest}  {output.name}\n", encoding="ascii")
print(output, digest)
