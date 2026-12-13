import { createHmac } from "node:crypto";

export const GUEST_EMAIL = "guest@demo.fleetsim.local";
export const GUEST_NAME = "Guest";

export function guestPassword(secret = process.env.BETTER_AUTH_SECRET ?? ""): string {
  if (!secret) throw new Error("BETTER_AUTH_SECRET is required");
  return createHmac("sha256", secret).update("fleetsim-guest").digest("base64url");
}

export function isGuestEmail(email: string | null | undefined): boolean {
  return email === GUEST_EMAIL;
}

export function isAdminEmail(email: string | null | undefined, list = process.env.ADMIN_EMAILS ?? ""): boolean {
  if (!email) return false;
  return list.split(",").map((entry) => entry.trim().toLowerCase()).filter(Boolean).includes(email.toLowerCase());
}

export function safeRedirect(target: string | null | undefined, fallback = "/app"): string {
  if (!target || /[\u0000-\u001f\u007f\\]/.test(target) || !target.startsWith("/") || target.startsWith("//")) return fallback;
  try {
    const url = new URL(target, "https://fleetsim.local");
    if (url.origin !== "https://fleetsim.local") return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
