import { eq } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { GUEST_EMAIL } from "@/server/auth/guest";
import { resetGuestWorkspace } from "@/server/samples";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: "CRON_SECRET is not set" }, { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) return Response.json({ error: "unauthorized" }, { status: 401 });
  const rows = await getDb().select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.email, GUEST_EMAIL)).limit(1);
  const guest = rows[0];
  if (!guest) return Response.json({ error: "guest account missing; run npm run seed" }, { status: 404 });
  await resetGuestWorkspace(guest.id, "cron");
  return Response.json({ ok: true });
}
