import { Prose } from "@/components/shell/Prose";

export const metadata = { title: "Terms" };

export default function Terms() {
  return (
    <Prose title="Terms" lead="FleetSim is a portfolio project. Use it to explore, not to run a warehouse.">
      <section>
        <h2>Simulated results</h2>
        <p>Every metric comes from seeded grid simulations of a 16 by 11 warehouse. They say nothing about physical robots, and five seeds on one map do not establish a general planner advantage.</p>
      </section>
      <section>
        <h2>Fair use</h2>
        <ul>
          <li>Copilot answers are limited to 20 a day per account and a shared daily limit for the demo account.</li>
          <li>Automated sign-ups and scraping are rate limited and may be blocked.</li>
        </ul>
      </section>
      <section>
        <h2>License</h2>
        <p>The engine and this site are released under the license in the FleetSim repository. The service is provided as is, without warranty.</p>
      </section>
    </Prose>
  );
}
