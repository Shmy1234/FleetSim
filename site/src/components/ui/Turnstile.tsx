"use client";

import { useEffect, useRef } from "react";

type TurnstileApi = { render: (element: HTMLElement, options: { sitekey: string; callback: (token: string) => void; "expired-callback": () => void }) => string; reset?: (id: string) => void; remove: (id: string) => void };

export function Turnstile({ siteKey, onToken, resetKey = 0 }: { siteKey: string; onToken: (token: string | null) => void; resetKey?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<string | null>(null);
  useEffect(() => {
    const render = () => {
      const api = (window as unknown as { turnstile?: TurnstileApi }).turnstile;
      if (!api || !ref.current || widgetRef.current) return;
      widgetRef.current = api.render(ref.current, { sitekey: siteKey, callback: (token) => onToken(token), "expired-callback": () => onToken(null) });
    };
    if (!document.querySelector("script[data-turnstile]")) {
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.dataset.turnstile = "1";
      script.onload = render;
      document.head.appendChild(script);
    } else render();
    const timer = window.setInterval(render, 500);
    return () => {
      window.clearInterval(timer);
      const api = (window as unknown as { turnstile?: TurnstileApi }).turnstile;
      if (widgetRef.current && api) api.remove(widgetRef.current);
      widgetRef.current = null;
    };
  }, [siteKey, onToken]);
  useEffect(() => {
    if (resetKey === 0) return;
    const api = (window as unknown as { turnstile?: TurnstileApi }).turnstile;
    if (widgetRef.current && api?.reset) api.reset(widgetRef.current);
    onToken(null);
  }, [resetKey, onToken]);
  return <div ref={ref} className="min-h-16" />;
}
