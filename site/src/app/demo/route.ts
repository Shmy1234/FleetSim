import { NextResponse } from "next/server";
import { getAuth } from "@/server/auth";
import { GUEST_EMAIL, guestPassword, safeRedirect } from "@/server/auth/guest";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const target = safeRedirect(url.searchParams.get("to"));
  const result = await getAuth()
    .api.signInEmail({ body: { email: GUEST_EMAIL, password: guestPassword() }, headers: request.headers, asResponse: true })
    .catch(() => null);
  if (!result || !result.ok) return NextResponse.redirect(new URL("/sign-in?error=guest", url), 303);
  const response = NextResponse.redirect(new URL(target, url), 303);
  for (const cookie of result.headers.getSetCookie()) response.headers.append("set-cookie", cookie);
  return response;
}
