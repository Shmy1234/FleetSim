import { Prose } from "@/components/shell/Prose";

export const metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <Prose title="Privacy" lead="What FleetSim stores about you, and what it never collects.">
      <section>
        <h2>What is stored</h2>
        <ul>
          <li>Your account: name, email address and a hashed password, or the profile your GitHub or Google sign-in shares.</li>
          <li>Your library: folder names, saved runs, scenario notes and which items you starred or opened.</li>
          <li>A daily count of copilot questions, and short-lived per-network counters that limit sign-in and copilot abuse.</li>
        </ul>
      </section>
      <section>
        <h2>What is not collected</h2>
        <p>There is no analytics, advertising or tracking script. Uploads are not supported. The demo workspace is shared and reset every night, so do not put anything personal in it.</p>
      </section>
      <section>
        <h2>The copilot</h2>
        <p>When an OpenAI key is configured, your question and a short list of facts from the run you are viewing are sent to OpenAI to write the answer. See the copilot page for details.</p>
      </section>
      <section>
        <h2>Deleting your data</h2>
        <p>Open an issue on the FleetSim repository and the account and its library will be removed.</p>
      </section>
    </Prose>
  );
}
