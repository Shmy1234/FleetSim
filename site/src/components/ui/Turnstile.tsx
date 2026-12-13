"use client";

import { useEffect, useRef } from "react";

type TurnstileApi = { render: (element: HTMLElement, options: { sitekey: string; callback: (token: string) => void; "expired-callback": () => void }) => string; remove: (id: string) => void };

export function Turnstile({ siteKey, onToken }: { siteKey: string; onToken: (token: string | null) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let widget: string | null = null;
    const render = () => {
      const api = (window as unknown as { turnstile?: TurnstileApi }).turnstile;
      if (!api || !ref.current || widget) return;
      widget = api.render(ref.current, { sitekey: siteKey, callback: (token) => onToken(token), "expired-callback": () => onToken(null) });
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
      if (widget && api) api.remove(widget);
    };
  }, [siteKey, onToken]);
  return <div ref={ref} className="min-h-16" />;
}
