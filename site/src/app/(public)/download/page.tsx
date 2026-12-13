import { Prose } from "@/components/shell/Prose";
import { GRID } from "@/lib/runs";
import { RELEASE_URL } from "@/lib/site";

export const metadata = { title: "Download" };

export default function Download() {
  return (
    <Prose title="Run FleetSim locally" lead="This site shows pre-computed runs. For any other fleet size, failure count or seed, run the engine on your machine.">
      <section>
        <h2>Release build</h2>
        <p>
          Download the platform ZIP from the <a href={RELEASE_URL}>v0.1.0 release</a>, extract it and run <code>node start.mjs</code> with Node 22 or newer. It opens the replay, the planner comparison and live fault injection backed by the C++ engine.
        </p>
      </section>
      <section>
        <h2>Command line</h2>
        <p>Build from source with CMake 3.20+, a C++20 compiler and Node 22, then run any scenario:</p>
        <pre tabIndex={0} className="num overflow-x-auto rounded-md border border-divider bg-surface p-4 text-sm">{`npm ci
node tools/demo.mjs --no-serve
build/demo/Release/fleetsim_cli --planner local --robots 10 --ticks ${GRID.ticks} --failures 7 --seed 3 --trace trace.json`}</pre>
        <p>The site&apos;s run library is produced the same way by <code>site/scripts/build-runs.mjs</code>.</p>
      </section>
    </Prose>
  );
}
