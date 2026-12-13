export const USER_DAILY_LIMIT = 20;
export const GUEST_DAILY_LIMIT_DEFAULT = 50;

export function guestDailyLimit(raw = process.env.GUEST_DAILY_AI_LIMIT): number {
  const parsed = Number.parseInt(raw ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : GUEST_DAILY_LIMIT_DEFAULT;
}

export function dayKey(now: Date): string {
  return now.toISOString().slice(0, 10);
}

export function usageSubject(viewer: { id: string; guest: boolean }): string {
  return viewer.guest ? "guest" : `user:${viewer.id}`;
}

export function dailyLimitFor(viewer: { guest: boolean }): number {
  return viewer.guest ? guestDailyLimit() : USER_DAILY_LIMIT;
}

export type WindowState = { windowStart: number; count: number };

export function nextWindow(state: WindowState | null, now: number, windowMs: number, max: number): { state: WindowState; allowed: boolean } {
  if (!state || now - state.windowStart >= windowMs) return { state: { windowStart: now, count: 1 }, allowed: true };
  if (state.count >= max) return { state, allowed: false };
  return { state: { windowStart: state.windowStart, count: state.count + 1 }, allowed: true };
}
