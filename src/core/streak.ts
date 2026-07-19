import { StreakData } from "./types";
import { getDateKeyOffset } from "./dateHelpers";
import { getJSON, setJSON } from "./storage";

export const STREAK_KEY = "daily-planner:streak";

export async function loadStreak(): Promise<StreakData> {
  const data = await getJSON<StreakData>(STREAK_KEY);
  return data ?? { count: 0, lastSavedDate: "" };
}

/** Same rule as the web app: +1 if the last save was yesterday, reset
 *  to 1 if a day was skipped, no change if already counted today. */
export async function bumpStreak(todayKey: string): Promise<StreakData> {
  const prev = await loadStreak();
  if (prev.lastSavedDate === todayKey) return prev;

  const yesterdayKey = getDateKeyOffset(-1);
  const nextCount = prev.lastSavedDate === yesterdayKey ? prev.count + 1 : 1;
  const next: StreakData = { count: nextCount, lastSavedDate: todayKey };
  await setJSON(STREAK_KEY, next);
  return next;
}