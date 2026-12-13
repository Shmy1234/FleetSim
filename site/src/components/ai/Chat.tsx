"use client";

import { ArrowUp } from "lucide-react";
import Link from "next/link";
import { useCallback, useRef, useState, type FormEvent } from "react";
import { Turnstile } from "@/components/ui/Turnstile";

type Citation = { n: number; label: string; href: string };
type Message = { role: "user" | "assistant"; text: string; citations?: Citation[]; notice?: string; tone?: "cap" | "error" };

export const SUGGESTIONS = ["Twelve robots with heavy failures, which planner copes better?", "Why does the 8 robot run with 10 failures stall?", "Draft a small fleet with no failures"];

export function Chat({ runId = null, turnstileSiteKey = null, compact = false }: { runId?: string | null; turnstileSiteKey?: string | null; compact?: boolean }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const onToken = useCallback((value: string | null) => setToken(value), []);

  async function ask(question: string) {
    if (!question.trim() || busy) return;
    if (turnstileSiteKey && !token) {
      setMessages((list) => [...list, { role: "assistant", text: "Complete the check above the box, then ask again.", tone: "error" }]);
      return;
    }
    setBusy(true);
    const submitToken = token;
    setMessages((list) => [...list, { role: "user", text: question }, { role: "assistant", text: "" }]);
    const update = (patch: (m: Message) => Message) => setMessages((list) => [...list.slice(0, -1), patch(list[list.length - 1]!)]);
    try {
      const response = await fetch("/api/ai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question, runId, turnstileToken: submitToken }) });
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (reader) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as { type: string; text?: string; citations?: Citation[]; used?: number; limit?: number };
          if (event.type === "meta") {
            update((m) => ({ ...m, citations: event.citations }));
            window.dispatchEvent(new CustomEvent("ai-usage", { detail: { used: event.used, limit: event.limit } }));
          } else if (event.type === "notice") update((m) => ({ ...m, notice: event.text }));
          else if (event.type === "text") update((m) => ({ ...m, text: m.text + (event.text ?? "") }));
          else if (event.type === "cap" || event.type === "error") update((m) => ({ ...m, text: event.text ?? "", tone: event.type as "cap" | "error" }));
        }
      }
    } catch {
      update((m) => ({ ...m, text: "The copilot could not be reached. Check your connection and try again.", tone: "error" }));
    } finally {
      if (turnstileSiteKey) {
        setToken(null);
        setTurnstileReset((count) => count + 1);
      }
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = inputRef.current?.value ?? "";
    if (inputRef.current) inputRef.current.value = "";
    void ask(value);
  }

  return (
    <div className={`flex min-h-0 flex-col gap-4 ${compact ? "h-full" : ""}`}>
      <div className={`grid content-start gap-4 overflow-y-auto ${compact ? "flex-1" : ""}`} aria-live="polite">
        {messages.length === 0 && (
          <div className="grid gap-2">
            <p className="text-sm text-text-2">Describe a scenario in plain words. The copilot maps it to the nearest seeded run and explains the bottlenecks, citing the replay and metrics it used.</p>
            {SUGGESTIONS.map((suggestion) => (
              <button key={suggestion} type="button" onClick={() => void ask(suggestion)} className="min-h-11 rounded-md border border-divider bg-surface px-3 text-left text-sm hover:bg-surface-2">
                {suggestion}
              </button>
            ))}
          </div>
        )}
        {messages.map((message, index) => (
          <div key={index} className={message.role === "user" ? "justify-self-end rounded-md bg-accent-soft px-3 py-2 text-sm" : "text-sm"}>
            {message.role === "assistant" && message.notice && <p className="mb-2 text-text-2">{message.notice}</p>}
            <p className={`whitespace-pre-wrap ${message.tone === "error" ? "text-danger" : ""} ${message.tone === "cap" ? "rounded-md border border-divider bg-surface-2 p-3" : ""}`} role={message.tone ? "status" : undefined}>
              {message.text || (busy && index === messages.length - 1 ? "Reading the run..." : "")}
            </p>
            {message.citations && message.citations.length > 0 && (
              <ol className="mt-2 grid gap-1">
                {message.citations.map((citation) => (
                  <li key={citation.n}>
                    <Link href={citation.href} className="inline-flex min-h-6 items-center gap-1 text-text-2 underline underline-offset-4 hover:text-text">
                      [{citation.n}] {citation.label}
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </div>
        ))}
      </div>
      {turnstileSiteKey && <Turnstile siteKey={turnstileSiteKey} onToken={onToken} resetKey={turnstileReset} />}
      <form onSubmit={submit} className="flex items-end gap-2">
        <label className="flex-1">
          <span className="sr-only">Ask the copilot</span>
          <textarea
            ref={inputRef}
            rows={2}
            maxLength={500}
            placeholder="Eight robots, a blocked aisle, local repair..."
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            className="block w-full resize-none rounded-md border border-divider-strong bg-surface px-3 py-2 text-sm"
          />
        </label>
        <button type="submit" disabled={busy} aria-label="Send" className="inline-flex size-11 items-center justify-center rounded-md bg-accent text-on-accent hover:bg-accent-hover disabled:opacity-50">
          <ArrowUp size={18} aria-hidden="true" />
        </button>
      </form>
      <p className="text-xs text-text-2">Answers come from simulated runs of the FleetSim engine, not a real warehouse.</p>
    </div>
  );
}
