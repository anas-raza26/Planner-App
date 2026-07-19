import { ScheduleBlock, WeeklyScheduleBlock } from "./types";
import { timeToMinutes, minutesToTime } from "./dateHelpers";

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