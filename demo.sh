#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")"

DATA=web/public/data
ROBOTS=${ROBOTS:-8}
TICKS=${TICKS:-400}
FAILURES=${FAILURES:-10}
SEEDS=${SEEDS:-5}

cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DFLEETSIM_BUILD_TESTS=OFF
cmake --build build --target fleetsim_cli fleetsim_bench

mkdir -p "$DATA"
rm -f "$DATA"/trace-*.json "$DATA"/bench.json "$DATA"/manifest.json
for planner in local global; do
  build/fleetsim_cli --planner "$planner" --robots "$ROBOTS" --ticks "$TICKS" --seed 1 \
    --failures "$FAILURES" --trace "$DATA/trace-$planner-1.json" >/dev/null
done
build/fleetsim_bench --robots "$ROBOTS" --ticks "$TICKS" --failures "$FAILURES" --seeds "$SEEDS" \
  >"$DATA/bench.json"
node tools/build-manifest.mjs "$DATA"

[ -d node_modules ] || npm ci
if [ "${1:-}" = "--no-serve" ]; then exit 0; fi
npm run dev -- --open
