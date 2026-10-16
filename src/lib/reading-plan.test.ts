import { describe, expect, it } from "vitest";
import { nextStreak, pagesPerDay, progressPercent, streakStatus } from "./reading-plan";

describe("reading plan", () => {
  it("splits remaining pages across days until the target date", () => {
    expect(pagesPerDay(300, 0, "2026-10-01", "2026-10-10")).toBe(30);
    expect(pagesPerDay(300, 290, "2026-10-01", "2026-10-10")).toBe(1);
  });
  it("overdue target asks to finish today", () => {
    expect(pagesPerDay(100, 40, "2026-10-20", "2026-10-10")).toBe(60);
  });
  it("progress percent", () => {
    expect(progressPercent(200, 50)).toBe(25);
    expect(progressPercent(null, 50)).toBe(0);
  });
});

describe("reading streak", () => {
  it("continues on consecutive days and resets after a gap", () => {
    expect(nextStreak(3, "2026-10-15", "2026-10-16")).toBe(4);
    expect(nextStreak(3, "2026-10-16", "2026-10-16")).toBe(3);
    expect(nextStreak(3, "2026-10-13", "2026-10-16")).toBe(1);
  });
  it("is at risk when the reader read yesterday but not today", () => {
    expect(streakStatus(4, "2026-10-15", "2026-10-16")).toBe("at-risk");
    expect(streakStatus(4, "2026-10-12", "2026-10-16")).toBe("lost");
  });
});
