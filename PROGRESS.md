# FleetSim progress

## 21 December 2026

- Issue #17 on `bench/warehouse-17` adds the C++ planner adapter, independent offline route checks, pinned Moving AI inputs and upstream PIBT. See [protocol and results](docs/warehouse.md) and [observations](docs/results/warehouse.jsonl).
- Nine standard prefixes, clean and closed. FleetSim solved none. PIBT solved the 100-agent large map under both conditions. All eight 1,000-agent solver attempts timed out. Local repair lacked initial plans there. The separate 100-shortest control passed all five checks at 63 ticks.
- Existing lifelong replay results and movement arbitration are unchanged. The next engineering question is how to handle failed prioritized searches that invalidate earlier reservations. Review standard failure counts separately from the control.
- Run `./verify --fast` before commits and `./verify --full` before a PR. The offline CTest contract needs Python 3.11+. Benchmark downloads and NumPy stay outside the normal gate.
