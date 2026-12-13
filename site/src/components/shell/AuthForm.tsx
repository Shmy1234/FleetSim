"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, type FormEvent } from "react";
import { Button, ButtonLink, Nudge } from "@/components/ui/Button";
import { Turnstile } from "@/components/ui/Turnstile";
import { authClient } from "@/lib/auth-client";

type Props = { mode: "sign-in" | "sign-up"; providers: { github: boolean; google: boolean }; turnstileSiteKey: string | null; next: string; initialError: string | null };

const field = "mt-1 block h-11 w-full rounded-md border border-divider-strong bg-surface px-3 text-text placeholder:text-text-2";

export function AuthForm({ mode, providers, turnstileSiteKey, next, initialError }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(initialError);
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const onToken = useCallback((value: string | null) => setToken(value), []);
  const signUp = mode === "sign-up";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "");
    const password = String(data.get("password") ?? "");
    setBusy(true);
    setError(null);
    const result = signUp
      ? await authClient.signUp.email({ email, password, name: String(data.get("name") ?? "") || email.split("@")[0]!, fetchOptions: token ? { headers: { "x-captcha-response": token } } : {} })
      : await authClient.signIn.email({ email, password });
    setBusy(false);
    if (result.error) {
      setError(result.error.status === 429 ? "Too many attempts from this network. Wait a minute and try again." : (result.error.message ?? "That did not work. Check the details and try again."));
      return;
    }
    router.push(next);
    router.refresh();
  }

  async function social(provider: "github" | "google") {
    await authClient.signIn.social({ provider, callbackURL: next });
  }

  return (
    <div className="w-full max-w-sm">
      <h1 className="font-display text-4xl font-semibold">{signUp ? "Create your workspace" : "Sign in to FleetSim"}</h1>
      <p className="mt-2 text-text-2">{signUp ? "Your library starts with three sample runs in a Getting started folder." : "Pick up where you left your saved runs and scenarios."}</p>
      <div className="mt-8">
        <ButtonLink href="/demo" native variant="secondary" className="w-full">
          Try the demo instead
          <Nudge>
            <ArrowRight size={16} aria-hidden="true" />
          </Nudge>
        </ButtonLink>
      </div>
      <div className="my-6 flex items-center gap-3 text-sm text-text-2">
        <span className="h-px flex-1 bg-divider" />
        or with an account
        <span className="h-px flex-1 bg-divider" />
      </div>
      {(providers.github || providers.google) && (
        <div className="mb-6 grid gap-2">
          {providers.github && (
            <Button type="button" onClick={() => social("github")}>
              Continue with GitHub
            </Button>
          )}
          {providers.google && (
            <Button type="button" onClick={() => social("google")}>
              Continue with Google
            </Button>
          )}
        </div>
      )}
      <form onSubmit={submit} className="grid gap-4" noValidate={false}>
        {signUp && (
          <label className="block text-sm font-medium">
            Name
            <input name="name" autoComplete="name" className={field} />
          </label>
        )}
        <label className="block text-sm font-medium">
          Email
          <input name="email" type="email" required autoComplete="email" className={field} />
        </label>
        <label className="block text-sm font-medium">
          Password
          <input name="password" type="password" required minLength={8} autoComplete={signUp ? "new-password" : "current-password"} className={field} />
        </label>
        {signUp && turnstileSiteKey && <Turnstile siteKey={turnstileSiteKey} onToken={onToken} />}
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <Button type="submit" variant="primary" disabled={busy || (signUp && Boolean(turnstileSiteKey) && !token)}>
          {busy ? "Working..." : signUp ? "Create account" : "Sign in"}
        </Button>
      </form>
      <p className="mt-6 text-sm text-text-2">
        {signUp ? "Already have an account? " : "New here? "}
        <Link href={signUp ? "/sign-in" : "/sign-up"} className="font-medium text-text underline underline-offset-4">
          {signUp ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}
