import { Prose } from "@/components/shell/Prose";
import { guestDailyLimit, USER_DAILY_LIMIT } from "@/lib/limits";

export const metadata = { title: "About the copilot" };

export default function AiPage() {
  return (
    <Prose title="The scenario copilot" lead="It drafts a warehouse scenario from plain words, maps it to the nearest seeded run and explains where robots waited.">
      <section>
        <h2>What it sees</h2>
        <ul>
          <li>Your question, and the run you are viewing when you ask from a run page.</li>
          <li>Facts computed on the server from that run and its paired run: tasks completed, wait ticks, robots replanned, the cells where robots waited longest, the busiest 20-tick window, the failure schedule and the longest stretch with no finished task.</li>
          <li>Nothing from other users, and nothing outside the seeded run library.</li>
        </ul>
      </section>
      <section>
        <h2>Its limits</h2>
        <ul>
          <li>It only knows the 36 seeded runs: 4, 8 or 12 robots, 0, 5 or 10 failures, seeds 1 and 2, both planners. Anything else is mapped to the nearest run and the answer says what changed.</li>
          <li>Every claim carries a citation that opens the run or the exact replay tick behind it.</li>
          <li>Accounts get {USER_DAILY_LIMIT} answers a day. The shared demo account gets {guestDailyLimit()} a day across all visitors.</li>
          <li>Without an OpenAI key it answers with a built-in summary written from the same facts.</li>
        </ul>
      </section>
      <section>
        <h2>The data is simulated</h2>
        <p>The runs come from the FleetSim C++ engine on a 16 by 11 grid. They are deterministic for a given seed and say nothing about physical robots.</p>
      </section>
    </Prose>
  );
}
