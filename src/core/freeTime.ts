import { ScheduleBlock, WeeklyScheduleBlock } from "./types";
import { timeToMinutes, minutesToTime, nowTimeString } from "./dateHelpers";

/* ------------------------------------------------------------------ *
 *  Free Time — combines a day's PERMANENT commitments (from the
 *  weekly schedule) with that day's SPECIFIC blocks (Day Schedule),
 *  then computes the gaps between them so you can see, at a glance,
 *  when you're actually free across the week.
 * ------------------------------------------------------------------ */

export interface BusyBlock {
  start: string; // "HH:MM"
  end: string;
  label: string;
  source: "permanent" | "day";
}

export interface FreeGap {
  start: string;
  end: string;
}

const DAY_START_MIN = 0; // 00:00
const DAY_END_MIN = 24 * 60; // 24:00 (end of day)

/** Combines and time-sorts a day's permanent + day-specific blocks
 *  into one list. Untitled blocks are kept (they still occupy time). */
export function combineDayBusyBlocks(permanent: WeeklyScheduleBlock[], daySpecific: ScheduleBlock[]): BusyBlock[] {
  const combined: BusyBlock[] = [
    ...permanent.map((b) => ({ start: b.start, end: b.end, label: b.label, source: "permanent" as const })),
    ...daySpecific.map((b) => ({ start: b.start, end: b.end, label: b.label, source: "day" as const })),
  ];
  return combined.sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
}

/** Merges overlapping/adjacent busy intervals (in minutes) so back-to-
 *  back or overlapping blocks don't create false gaps between them. */
function mergeMinuteIntervals(intervals: { start: number; end: number }[]): { start: number; end: number }[] {
  if (intervals.length === 0) return [];
  const sorted = [...intervals].sort((a, b) => a.start - b.start);
  const merged: { start: number; end: number }[] = [{ ...sorted[0] }];
  for (let i = 1; i < sorted.length; i++) {
    const last = merged[merged.length - 1];
    const cur = sorted[i];
    if (cur.start <= last.end) {
      last.end = Math.max(last.end, cur.end);
    } else {
      merged.push({ ...cur });
    }
  }
  return merged;
}

/** The free gaps left over across a full day (00:00–24:00) once every
 *  busy block is accounted for. */
export function computeFreeGaps(busy: BusyBlock[]): FreeGap[] {
  const minuteIntervals = busy.map((b) => ({ start: timeToMinutes(b.start), end: timeToMinutes(b.end) }));
  const merged = mergeMinuteIntervals(minuteIntervals);

  const gaps: FreeGap[] = [];
  let cursor = DAY_START_MIN;
  merged.forEach((b) => {
    if (b.start > cursor) gaps.push({ start: minutesToTime(cursor), end: minutesToTime(b.start) });
    cursor = Math.max(cursor, b.end);
  });
  if (cursor < DAY_END_MIN) gaps.push({ start: minutesToTime(cursor), end: "24:00" });

  return gaps;
}

/** Total free minutes across the day — used for a quick "X hours free" summary. */
export function totalFreeMinutes(gaps: FreeGap[]): number {
  return gaps.reduce((sum, g) => {
    const end = g.end === "24:00" ? 1440 : timeToMinutes(g.end);
    return sum + (end - timeToMinutes(g.start));
  }, 0);
}

export interface RemainingFreeSummary {
  totalMinutes: number; // free minutes left today, counting from `nowTime` onward
  isFreeRightNow: boolean; // true if `nowTime` itself falls inside a free gap
  nextFreeStart: string | null; // when the next free stretch starts, if not free right now; null if none left today
}

/** Same idea as the Free Time tab, but answers "how much free time is
 *  left TODAY, from right now?" instead of the whole day's total —
 *  what you actually want glanceable on the Today screen. Recomputes
 *  from the current clock time each time it's called; it doesn't tick
 *  on its own, so it's as fresh as the last time this screen rendered. */
export function getRemainingFreeSummary(busy: BusyBlock[], nowTime: string = nowTimeString()): RemainingFreeSummary {
  const gaps = computeFreeGaps(busy);
  const nowMin = timeToMinutes(nowTime);

  let totalMinutes = 0;
  let isFreeRightNow = false;
  let nextFreeStart: string | null = null;

  gaps.forEach((g) => {
    const gStart = timeToMinutes(g.start);
    const gEnd = g.end === "24:00" ? 1440 : timeToMinutes(g.end);
    if (gEnd <= nowMin) return; // entirely in the past — irrelevant

    const effectiveStart = Math.max(gStart, nowMin);
    totalMinutes += gEnd - effectiveStart;

    if (gStart <= nowMin && nowMin < gEnd) {
      isFreeRightNow = true;
    } else if (nextFreeStart === null && gStart > nowMin) {
      nextFreeStart = g.start;
    }
  });

  return { totalMinutes, isFreeRightNow, nextFreeStart };
}

/** "3h 20m", "45m", "2h" — shared by the Today screen and Free Time tab. */
export function formatFreeDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}