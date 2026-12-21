from hashlib import sha256
from io import BytesIO
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1] / "artifacts" / "mapf"
NAME = "warehouse-10-20-10-2-1"
LARGE = "warehouse-20-40-10-2-2"
URL = "https://movingai.com/benchmarks/mapf/" + NAME + ".map"
REV = "a3c97f60413c6619a29a5022969896bc54877edc"
FILES = {
    LARGE + ".map": "eae2a3f5298b1e113bfc32b5b4404f5de5105365d237df63cc9dc9e2d1c73713",
    LARGE + "-random-1.scen": "a18aff1edfc906d007bbfbb77e4ba3eab3822850758ddbeeb8ff499801c55649",
    NAME + ".map": "c8d1b2f24788ed6bd1ccf45065b96b4ce82d65f88c72de750e03e2758637bff0",
    NAME + "-random-1.scen": "cc8694ea3b0781781bde18fab744386cecc09a836e7cbf12849728ef07a19868",
    NAME + "-random-2.scen": "18f034a2297b24efccf9d311ae37162c72885c70859eb6a387a312039dcc7055",
}
BIG_URL = URL.replace(NAME, LARGE)
SOURCES = {
    BIG_URL + ".zip": "23434acb6020936a0e55a65bb679a14cdaf3a6ee899302d99792c98d29b7a4f5",
    BIG_URL + "-scen-random.zip": "da3072a7fcc9c4a855db37e9f942a415a8a63a577abb06da744249593eb6f8d9",
    URL + ".zip": "96db9e07ca14986a2786e1771a7eab7686b89d628e67700bb4b3c02b84c4c462",
    URL + "-scen-random.zip": "ea7481004e632f3e096a760dfa31aef2a3de1a45a44e618b6a1b9bfd34897d2b",
    "https://codeload.github.com/Kei18/pypibt/zip/" + REV:
        "3d70b5982a6a53980c14f4549bbd8f37fa7638e4b4d2e088b8b67abfee2cb848",
}


def checked(data: bytes, digest: str) -> bytes:
    if sha256(data).hexdigest() != digest:
        raise ValueError(f"SHA-256 mismatch, expected {digest}")
    return data


def read(name: str) -> str:
    return checked((ROOT / name).read_bytes(), FILES[name]).decode("ascii")


def fetch() -> None:
    ROOT.mkdir(parents=True, exist_ok=True)
    for url, digest in SOURCES.items():
        with urlopen(url, timeout=60) as response:
            data = checked(response.read(), digest)
        with ZipFile(BytesIO(data)) as archive:
            for member in archive.namelist():
                name = Path(member).name
                if name in FILES:
                    (ROOT / name).write_bytes(checked(archive.read(member), FILES[name]))
                elif member.startswith(f"pypibt-{REV}/src/pypibt/") and name.endswith(".py"):
                    package = ROOT / "lib" / "pypibt"
                    package.mkdir(parents=True, exist_ok=True)
                    (package / name).write_bytes(archive.read(member))


if __name__ == "__main__":
    fetch()
