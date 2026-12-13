import OpenAI from "openai";
import { headers } from "next/headers";
import { getAuth } from "@/server/auth";
import { isGuestEmail } from "@/server/auth/guest";
import { brief, stubAnswer, SYSTEM_PROMPT } from "@/server/ai/copilot";
import { verifyTurnstile } from "@/server/ai/turnstile";
import { consumeDaily, consumeIp } from "@/server/ai/usage";
import { chooseRun } from "@/server/ai/copilot";
import { loadTrace } from "@/server/runs/catalog";
import { pairOf } from "@/lib/runs";

export const dynamic = "force-dynamic";

type Event = Record<string, unknown>;

function line(event: Event): Uint8Array {
  return new TextEncoder().encode(JSON.stringify(event) + "\n");
}

function respond(events: Event[]): Response {
  return new Response(events.map((event) => JSON.stringify(event)).join("\n") + "\n", { headers: { "content-type": "application/x-ndjson" } });
}

export async function POST(request: Request): Promise<Response> {
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) return respond([{ type: "error", text: "Sign in or try the demo to ask the copilot." }]);
  const viewer = { id: session.user.id, guest: isGuestEmail(session.user.email) };
  const body = (await request.json().catch(() => ({}))) as { question?: unknown; runId?: unknown; turnstileToken?: unknown };
  const question = typeof body.question === "string" ? body.question.trim().slice(0, 500) : "";
  const runId = typeof body.runId === "string" ? body.runId : null;
  if (!question) return respond([{ type: "error", text: "Describe a scenario or ask about a run." }]);
  const ip = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ?? requestHeaders.get("x-real-ip");
  if (ip && !(await consumeIp(`ai:${ip}`, 10 * 60 * 1000, 30))) {
    return respond([{ type: "cap", text: "Too many questions from this network in the last 10 minutes. The replays and metrics still work while you wait." }]);
  }
  if (viewer.guest && !(await verifyTurnstile(typeof body.turnstileToken === "string" ? body.turnstileToken : undefined, ip ?? null))) {
    return respond([{ type: "error", text: "Complete the check above the box, then ask again." }]);
  }
  const usage = await consumeDaily(viewer);
  if (!usage.allowed) {
    const text = viewer.guest
      ? `The demo account has used all ${usage.limit} copilot answers for today. Create a free account for your own 20 a day, or keep exploring the replays.`
      : `You have used all ${usage.limit} copilot answers for today. They reset at midnight UTC. The replays, metrics and compare views still work.`;
    return respond([{ type: "cap", text, used: usage.used, limit: usage.limit }]);
  }
  const chosen = chooseRun(question, runId);
  const pair = pairOf(chosen.run);
  const [runTrace, pairTrace] = await Promise.all([loadTrace(chosen.run.id), pair ? loadTrace(pair.id) : Promise.resolve(null)]);
  if (!runTrace) return respond([{ type: "error", text: "The run library is not loaded yet. Run npm run seed, then ask again." }]);
  const briefing = brief(question, runId, { run: runTrace, pair: pairTrace });
  const meta = { type: "meta", runId: briefing.run.id, citations: briefing.citations, used: usage.used, limit: usage.limit };
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    return respond([meta, { type: "notice", text: "No OpenAI key is configured, so this answer is the built-in summary of the run data." }, { type: "text", text: stubAnswer(briefing) }, { type: "done" }]);
  }
  const client = new OpenAI({ apiKey: key });
  const facts = briefing.lines.map((fact, index) => `${index + 1}. ${fact}`).join("\n");
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      controller.enqueue(line(meta));
      try {
        const completion = await client.chat.completions.create({
          model: process.env.OPENAI_MODEL || "gpt-5-nano",
          stream: true,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: `Question: ${question}\n\nFacts:\n${facts}` },
          ],
        });
        for await (const chunk of completion) {
          const text = chunk.choices[0]?.delta?.content;
          if (text) controller.enqueue(line({ type: "text", text }));
        }
      } catch {
        controller.enqueue(line({ type: "notice", text: "The AI service did not answer, so here is the built-in summary of the run data." }));
        controller.enqueue(line({ type: "text", text: stubAnswer(briefing) }));
      }
      controller.enqueue(line({ type: "done" }));
      controller.close();
    },
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson", "cache-control": "no-store" } });
}
