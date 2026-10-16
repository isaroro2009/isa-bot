/** Pure reading-plan and streak rules shared by the library UI and tests. */

export function daysBetween(fromISO: string, toISO: string): number {
  const a = Date.UTC(+fromISO.slice(0, 4), +fromISO.slice(5, 7) - 1, +fromISO.slice(8, 10));
  const b = Date.UTC(+toISO.slice(0, 4), +toISO.slice(5, 7) - 1, +toISO.slice(8, 10));
  return Math.round((b - a) / 86_400_000);
}

/** Pages per day needed to finish by the target date (target day included). */
export function pagesPerDay(totalPages: number, currentPage: number, todayISO: string, targetISO: string): number {
  const left = Math.max(0, totalPages - currentPage);
  if (!left) return 0;
  const days = Math.max(1, daysBetween(todayISO, targetISO) + 1);
  return Math.ceil(left / days);
}

export function progressPercent(totalPages: number | null, currentPage: number): number {
  if (!totalPages || totalPages <= 0) return 0;
  return Math.min(100, Math.round((currentPage / totalPages) * 100));
}

/** Streak continues if the last read was yesterday, stays if today, resets otherwise. */
export function nextStreak(streak: number, lastReadISO: string | null, todayISO: string): number {
  if (!lastReadISO) return 1;
  const gap = daysBetween(lastReadISO, todayISO);
  if (gap <= 0) return Math.max(1, streak);
  if (gap === 1) return streak + 1;
  return 1;
}

/** Streak at risk: the reader has not logged reading today but did yesterday. */
export function streakStatus(streak: number, lastReadISO: string | null, todayISO: string): "done" | "at-risk" | "lost" | "none" {
  if (!lastReadISO || !streak) return "none";
  const gap = daysBetween(lastReadISO, todayISO);
  if (gap <= 0) return "done";
  if (gap === 1) return "at-risk";
  return "lost";
}

export function todayLocalISO(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
