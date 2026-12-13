import { migrate as migrateNeon } from "drizzle-orm/neon-serverless/migrator";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { migrate as migratePostgres } from "drizzle-orm/postgres-js/migrator";
import { dbKind, getDb } from "./index";

export async function runMigrations(migrationsFolder = "drizzle"): Promise<void> {
  const db = getDb();
  const kind = dbKind();
  const config = { migrationsFolder };
  if (kind === "pglite") await migratePglite(db as never, config);
  else if (kind === "neon") await migrateNeon(db as never, config);
  else await migratePostgres(db, config);
}
