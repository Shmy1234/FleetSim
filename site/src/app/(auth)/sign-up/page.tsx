import { redirect } from "next/navigation";
import { AuthForm } from "@/components/shell/AuthForm";
import { oauthProviders } from "@/server/auth";
import { safeRedirect } from "@/server/auth/guest";
import { currentViewer } from "@/server/auth/session";

export const metadata = { title: "Create an account" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const params = await searchParams;
  const next = safeRedirect(params.next);
  const viewer = await currentViewer();
  if (viewer && !viewer.guest) redirect(next);
  const error = params.error === "guest" ? "The demo workspace is not ready. Run npm run seed, or create an account." : null;
  return <AuthForm mode="sign-up" providers={oauthProviders()} turnstileSiteKey={process.env.TURNSTILE_SITE_KEY || null} next={next} initialError={error} />;
}
