# Windows CLI test timing

On 21 December 2026, the unchanged fast check at `6e861dd` passed 127 of 128
Vitest tests and all 99 CTest cases. The report test took 7,075 ms against a
5,000 ms deadline. It ran two synchronous Node processes in sequence, so the
second launch had only the time left after the first.

## What the independent measurements show

The original report case took 6,047, 4,441, 3,117 and 5,704 ms on Node 24
and 5,392, 4,618, 4,159 and 4,304 ms on Node 26 in full suites. Three of
eight timed out. With only the tool tests running it took 981 and 1,067 ms
respectively. In six full suites with separate cases, usage took 1,645 to
3,987 ms and valid output took 371 to 1,982 ms. All six passed.

Five standalone probes per runtime gave these elapsed ranges in milliseconds.

| Operation | Node 24 | Node 26 |
| --- | ---: | ---: |
| Empty Node process | 220-748 | 289-752 |
| Report usage | 393-1,080 | 218-917 |
| Valid report | 361-926 | 526-1,572 |
| Demo help | 434-737 | 494-739 |
| Demo invalid flag | 417-867 | 317-1,288 |
| DOM probe | 2,264-2,891 | 1,429-2,182 |
| In-process report formatting | 0.251-49.474 | 0.316-18.047 |

The overlap with empty launches and the difference under suite load are
consistent with startup contention. The probes cannot isolate a particular
OS or DOM cost. The baseline suite reported approximately 15.85 seconds
per worker for spawn and environment combined. This includes work outside
the test deadline.

The two report outcomes now have independent tests, as demo help and invalid
flags already did. Both still launch the real script and check its exit status
and exact output or usage guidance. A single slow launch can still time out.
No production code changed and these measurements establish no CLI speedup.

## Reproduction

Use VS 2022 Build Tools with `VsDevCmd.bat -arch=x64 -host_arch=x64`, then
Git Bash with `--noprofile --norc`. Put `/usr/bin` first on PATH and export
`CTEST_PARALLEL_LEVEL=3` for native tests. Check `node -p process.execPath`
and `node -v`. Use the selected executable for npm's `npm-cli.js ci` and
`node_modules/vitest/vitest.mjs run --reporter=verbose`. Run the complete
suite twice per install with default workers, isolation and timeouts.

## Initial split with report and demo in separate files

Times are milliseconds for each real CLI case and seconds for the suite.
A PATH lookup selected Node 26 for the first planned Node 24 batch.
Both Node 26 installs are included here under their actual runtime.
The Node 24 batch uses an explicit executable path.

| Runtime | Install/run | Report usage | Report valid | Demo help | Demo invalid | Suite (s) | Passed |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 26.13.1 | A/1 | 4249 | 2445 | 4031 | 2327 | 47.88 | 129/129 |
| 26.13.1 | A/2 | 3315 | 2507 | 3800 | 2378 | 45.59 | 129/129 |
| 26.13.1 | B/1 | 3120 | 1148 | 1557 | 2662 | 36.56 | 129/129 |
| 26.13.1 | B/2 | 2191 | 3130 | 2066 | 1927 | 45.05 | 129/129 |
| 24.0.0 | C/1 | 2434 | 758 | 1110 | 692 | 22.85 | 129/129 |
| 24.0.0 | C/2 | 2657 | 1056 | 2802 | 712 | 21.87 | 129/129 |

The subsequent Node 26 fast gate failed 1 of 129 tests. Report usage alone
took 5,233 ms in a 54.62 s suite. All 99 native tests passed. Splitting
the report case still allowed report and demo processes to launch together.

## Grouped CLI tests

The four subprocess cases now run in one file in Vitest's default sequential
order. Each test starts a fresh process under the original five-second deadline.
Other files can still run in parallel. Workers and file isolation use defaults.

| Runtime | Install/run | Report usage | Report valid | Demo help | Demo invalid | Suite (s) | Passed |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 24.0.0 | D/1 | 2663 | 504 | 245 | 286 | 20.94 | 129/129 |
| 24.0.0 | D/2 | 572 | 2232 | 526 | 205 | 19.83 | 129/129 |
| 26.13.1 | E/1 | 4810 | 2372 | 2162 | 1789 | 54.43 | 129/129 |
| 26.13.1 | E/2 | 1449 | 1642 | 1599 | 3618 | 40.56 | 129/129 |

The grouped fast gate passed. The clean full gate passed the tests but failed
the guard because moving tests reduced the case counts in both original files.
The final layout names each demo flag outcome separately and gives missing
and corrupt inputs separate file-reader cases. The CLI cases are unchanged.

## Grouped cases before environment isolation

| Runtime | Install/run | Report usage | Report valid | Demo help | Demo invalid | Suite (s) | Passed |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 24.0.0 | F/1 | 3092 | 1111 | 1454 | 1080 | 29.25 | 132/132 |
| 24.0.0 | F/2 | 579 | 2331 | 2033 | 3166 | 26.26 | 132/132 |
| 26.13.1 | G/1 | 4192 | 3698 | 2870 | 2189 | 55.65 | 132/132 |
| 26.13.1 | G/2 | 3445 | 3381 | 10542 | 3316 | 78.24 | 131/132 |

Demo help timed out in G/2. Vitest reported about 23.62 seconds of startup
per worker in that run. Six additional standalone demo help launches with
pipes took 3,561, 4,800, 3,396, 2,301, 3,026 and 2,512 ms. Six interleaved
launches with file output took 4,745, 4,515, 2,837, 4,121, 3,366 and 3,068 ms.
All returned the expected help, empty stderr and status zero. The comparison
gave no clear reason to replace the original pipes.

Grouping removes overlap between the CLI cases. The single-process demo
timeout remains unresolved under load. These runs cannot rank Node versions.

## Running the CLI after the other projects

At `a641e28`, the clean full gate timed out on report usage at 6,833 ms
(131/132). The next unchanged fast gate passed 132/132 in 29.29 s and
99/99 native tests. A passing run alone did not establish reliability.

Vitest now runs the TypeScript logic tests in Node. The TSX tests and
keyboard tests keep jsdom and the canvas setup. The CLI project uses Node
and starts after both other projects finish, so its four launches no longer
compete with their setup or execution. File isolation, worker count, default
exclusions and the five-second deadline remain at Vitest defaults.

Each pair below used a fresh npm ci and the explicit node.exe for that
runtime. Times are milliseconds per case and seconds for the full suite.

| Runtime | Install/run | Report usage | Report valid | Demo help | Demo invalid | Suite (s) | Passed |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 24.0.0 | H/1 | 286 | 398 | 222 | 441 | 13.83 | 132/132 |
| 24.0.0 | H/2 | 178 | 253 | 165 | 171 | 9.78 | 132/132 |
| 26.13.1 | I/1 | 1026 | 1012 | 1236 | 1111 | 33.51 | 132/132 |
| 26.13.1 | I/2 | 1592 | 1608 | 1787 | 1227 | 45.32 | 132/132 |

Each verbose log matched all 132 unique file and test names at `a641e28`
exactly once across 19 files. Node ran 86 cases, jsdom ran 42 and the CLI
ran four last. Compared with `6e861dd`, separating three flag outcomes,
two file errors and two report outcomes accounts for the rise from 128 to
132. The affected files retain all 52 assertion lines and four real process
calls. These runs measure scheduling under varying host load. They cannot
rule out a slow launch under external load or establish a production speedup.
