import { readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { closeDb, databaseUrl, dbKind, getDb, schema } from "../src/server/db";
import { runMigrations } from "../src/server/db/migrate";
import { getAuth } from "../src/server/auth";
import { GUEST_EMAIL, GUEST_NAME, guestPassword } from "../src/server/auth/guest";
import { resetGuestWorkspace } from "../src/server/samples";

async function main() {
  if (process.env.SEED_FRESH === "1" && dbKind() === "pglite") rmSync(databaseUrl().replace(/^pglite:\/\//, ""), { recursive: true, force: true });
  await runMigrations();
  const db = getDb();
  const folder = join(process.cwd(), "data", "runs");
  const files = readdirSync(folder).filter((file) => file.endsWith(".json") && file !== "index.json");
  for (const file of files) {
    const run = JSON.parse(readFileSync(join(folder, file), "utf8"));
    const row = { id: run.id, planner: run.planner, robots: run.robots, failures: run.failures, seed: run.seed, ticks: run.ticks, label: run.label, command: run.command, metrics: run.metrics, trace: run.trace };
    await db.insert(schema.runs).values(row).onConflictDoUpdate({ target: schema.runs.id, set: row });
  }
  let guest = (await db.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.email, GUEST_EMAIL)).limit(1))[0];
  if (!guest) {
    await getAuth().api.signUpEmail({ body: { email: GUEST_EMAIL, password: guestPassword(), name: GUEST_NAME } });
    guest = (await db.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.email, GUEST_EMAIL)).limit(1))[0];
  }
  if (!guest) throw new Error("guest account was not created");
  await resetGuestWorkspace(guest.id, "seed");
  console.log(`seeded ${files.length} runs and the guest workspace`);
  await closeDb();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
