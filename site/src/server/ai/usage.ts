import { and, eq, sql } from "drizzle-orm";
import { dailyLimitFor, dayKey, usageSubject } from "@/lib/limits";
import { getDb, schema } from "../db";

export async function usageToday(viewer: { id: string; guest: boolean }, now = new Date()): Promise<{ used: number; limit: number }> {
  const rows = await getDb().select({ count: schema.aiUsage.count }).from(schema.aiUsage).where(and(eq(schema.aiUsage.subject, usageSubject(viewer)), eq(schema.aiUsage.day, dayKey(now)))).limit(1);
  return { used: rows[0]?.count ?? 0, limit: dailyLimitFor(viewer) };
}

export async function consumeDaily(viewer: { id: string; guest: boolean }, now = new Date()): Promise<{ allowed: boolean; used: number; limit: number }> {
  const limit = dailyLimitFor(viewer);
  const subject = usageSubject(viewer);
  const day = dayKey(now);
  const rows = await getDb()
    .insert(schema.aiUsage)
    .values({ subject, day, count: 1 })
    .onConflictDoUpdate({ target: [schema.aiUsage.subject, schema.aiUsage.day], set: { count: sql`${schema.aiUsage.count} + 1` }, setWhere: sql`${schema.aiUsage.count} < ${limit}` })
    .returning({ count: schema.aiUsage.count });
  const row = rows[0];
  if (!row) return { allowed: false, used: limit, limit };
  return { allowed: true, used: row.count, limit };
}

export async function consumeIp(key: string, windowMs: number, max: number, now = Date.now()): Promise<boolean> {
  const rows = await getDb()
    .insert(schema.ipLimits)
    .values({ key, windowStart: now, count: 1 })
    .onConflictDoUpdate({
      target: schema.ipLimits.key,
      set: {
        windowStart: sql`case when ${now} - ${schema.ipLimits.windowStart} >= ${windowMs} then ${now} else ${schema.ipLimits.windowStart} end`,
        count: sql`case when ${now} - ${schema.ipLimits.windowStart} >= ${windowMs} then 1 else ${schema.ipLimits.count} + 1 end`,
      },
      setWhere: sql`(${now} - ${schema.ipLimits.windowStart} >= ${windowMs}) or (${schema.ipLimits.count} < ${max})`,
    })
    .returning({ key: schema.ipLimits.key });
  return rows.length === 1;
}

export async function usageTotals(now = new Date()): Promise<{ subject: string; count: number }[]> {
  return getDb().select({ subject: schema.aiUsage.subject, count: schema.aiUsage.count }).from(schema.aiUsage).where(eq(schema.aiUsage.day, dayKey(now)));
}
