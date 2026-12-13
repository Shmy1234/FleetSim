import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { Pool } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { drizzle as drizzlePostgres, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Db = PostgresJsDatabase<typeof schema>;
export type DbKind = "pglite" | "neon" | "postgres";

type Holder = { db?: Db; kind?: DbKind; close?: () => Promise<void> };
const holder = globalThis as unknown as { __fleetsimDb?: Holder };

export function databaseUrl(): string {
  return process.env.DATABASE_URL || "pglite://.data/dev";
}

export function dbKind(url = databaseUrl()): DbKind {
  if (url.startsWith("pglite:")) return "pglite";
  if (url.includes(".neon.tech")) return "neon";
  return "postgres";
}

function connect(): Holder {
  const url = databaseUrl();
  const kind = dbKind(url);
  if (kind === "pglite") {
    const path = url.replace(/^pglite:\/\//, "");
    const client = path === "memory" ? new PGlite() : (mkdirSync(dirname(path), { recursive: true }), new PGlite(path));
    return { db: drizzlePglite(client, { schema }) as unknown as Db, kind, close: () => client.close() };
  }
  if (kind === "neon") {
    const pool = new Pool({ connectionString: url });
    return { db: drizzleNeon(pool, { schema }) as unknown as Db, kind, close: () => pool.end() };
  }
  const client = postgres(url, { max: 5 });
  return { db: drizzlePostgres(client, { schema }), kind, close: () => client.end() };
}

export function getDb(): Db {
  if (!holder.__fleetsimDb?.db) holder.__fleetsimDb = connect();
  return holder.__fleetsimDb.db as Db;
}

export async function closeDb(): Promise<void> {
  const current = holder.__fleetsimDb;
  holder.__fleetsimDb = undefined;
  await current?.close?.();
}

export { schema };
