import { describe, expect, it } from "vitest";
import { dailyLimitFor, dayKey, guestDailyLimit, nextWindow, usageSubject, USER_DAILY_LIMIT } from "@/lib/limits";
import { breadcrumbs, canMoveFolder, cleanName } from "@/lib/tree";
import { safeRedirect } from "@/server/auth/guest";

const folders = [
  { id: "a", parentId: null, name: "A" },
  { id: "b", parentId: "a", name: "B" },
  { id: "c", parentId: "b", name: "C" },
];

describe("folder tree", () => {
  it("builds breadcrumbs from the root", () => {
    expect(breadcrumbs(folders, "c").map((f) => f.name)).toEqual(["A", "B", "C"]);
  });
  it("refuses to move a folder into its own subtree", () => {
    expect(canMoveFolder(folders, "a", "c")).toBe(false);
    expect(canMoveFolder(folders, "c", null)).toBe(true);
  });
  it("cleans names", () => {
    expect(cleanName("  ")).toBeNull();
    expect(cleanName("x".repeat(120))?.length).toBe(80);
  });
});

describe("limits", () => {
  it("gives guests and users separate daily caps", () => {
    expect(dailyLimitFor({ guest: false })).toBe(USER_DAILY_LIMIT);
    expect(guestDailyLimit("7")).toBe(7);
    expect(guestDailyLimit("nope")).toBe(50);
    expect(usageSubject({ id: "u1", guest: true })).toBe("guest");
    expect(usageSubject({ id: "u1", guest: false })).toBe("user:u1");
    expect(dayKey(new Date("2026-12-13T23:59:00Z"))).toBe("2026-12-13");
  });
  it("opens a new IP window after it expires", () => {
    let state = nextWindow(null, 0, 1000, 2);
    state = nextWindow(state.state, 10, 1000, 2);
    expect(nextWindow(state.state, 20, 1000, 2).allowed).toBe(false);
    expect(nextWindow(state.state, 1500, 1000, 2).allowed).toBe(true);
  });
});

describe("redirects", () => {
  it("only allows local paths", () => {
    expect(safeRedirect("/app/library")).toBe("/app/library");
    expect(safeRedirect("//evil.example")).toBe("/app");
    expect(safeRedirect("https://evil.example")).toBe("/app");
    expect(safeRedirect(undefined)).toBe("/app");
  });
});
