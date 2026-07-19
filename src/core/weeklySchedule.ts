import { Weekday, WeeklyScheduleBlock } from "./types";
import { getJSON, setJSON } from "./storage";

export const WEEKLY_SCHEDULE_KEY = "daily-planner:weekly-schedule";

export const WEEKDAY_ORDER: Weekday[] = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

export const WEEKDAY_META: Record<Weekday, { label: string; short: string }> = {
  monday: { label: "Monday", short: "Mon" },
  tuesday: { label: "Tuesday", short: "Tue" },
  wednesday: { label: "Wednesday", short: "Wed" },
  thursday: { label: "Thursday", short: "Thu" },
  friday: { label: "Friday", short: "Fri" },
  saturday: { label: "Saturday", short: "Sat" },
  sunday: { label: "Sunday", short: "Sun" },
};

export async function loadWeeklySchedule(): Promise<WeeklyScheduleBlock[]> {
  const data = await getJSON<WeeklyScheduleBlock[]>(WEEKLY_SCHEDULE_KEY);
  return Array.isArray(data) ? data : [];
}

export async function saveWeeklySchedule(blocks: WeeklyScheduleBlock[]): Promise<void> {
  await setJSON(WEEKLY_SCHEDULE_KEY, blocks);
}

/** All permanent blocks for a given weekday, sorted by start time. */
export function getBlocksForDay(blocks: WeeklyScheduleBlock[], day: Weekday): WeeklyScheduleBlock[] {
  return blocks.filter((b) => b.day === day).sort((a, b) => a.start.localeCompare(b.start));
}