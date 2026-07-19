/* ------------------------------------------------------------------ *
 *  Date / time helpers — copied over from the web app UNCHANGED.
 *  These are pure functions (Date math + string formatting), so they
 *  work identically in React Native. Nothing here needed a rewrite.
 * ------------------------------------------------------------------ */

export function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

export function getDateKeyOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

export function addDaysToKey(dateKey: string, days: number): string {
  const d = new Date(dateKey + "T00:00:00");
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

export function daysBetween(fromKey: string, toKey: string): number {
  const a = new Date(fromKey + "T00:00:00").getTime();
  const b = new Date(toKey + "T00:00:00").getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export function getCurrentMonthPrefix(): string {
  return getTodayKey().slice(0, 7); // "YYYY-MM"
}

export function formatFriendlyDate(dateKey: string): string {
  const d = new Date(dateKey + "T00:00:00");
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

export function formatMonthLabel(monthPrefix: string): string {
  const d = new Date(monthPrefix + "-01T00:00:00");
  return d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

export function formatShortDate(dateKey: string): string {
  const d = new Date(dateKey + "T00:00:00");
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function getWeekdayLabel(dateKey: string): string {
  const d = new Date(dateKey + "T00:00:00");
  return d.toLocaleDateString("en-GB", { weekday: "short" });
}

const WEEKDAY_KEYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;

/** Converts a date key to its weekday name ("monday", "tuesday", …),
 *  used to look up that day's recurring blocks in the permanent
 *  weekly schedule. */
export function getWeekdayKey(dateKey: string): (typeof WEEKDAY_KEYS)[number] {
  const d = new Date(dateKey + "T00:00:00");
  return WEEKDAY_KEYS[d.getDay()];
}

/** Monday–Sunday date keys for the week containing `todayKey`. */
export function getWeekDates(todayKey: string): string[] {
  const d = new Date(todayKey + "T00:00:00");
  const day = d.getDay(); // 0 = Sunday
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(d);
  monday.setDate(d.getDate() + mondayOffset);
  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    const dt = new Date(monday);
    dt.setDate(monday.getDate() + i);
    dates.push(toDateKey(dt));
  }
  return dates;
}

export function nowTimeString(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** Adds whole hours to a "HH:MM" string, wrapping past midnight back to 00:00. */
export function addHoursToTime(time: string, hours: number): string {
  const [h, m] = time.split(":").map(Number);
  const totalMinutes = (((h * 60 + m + hours * 60) % (24 * 60)) + 24 * 60) % (24 * 60);
  const nextH = Math.floor(totalMinutes / 60);
  const nextM = totalMinutes % 60;
  return `${String(nextH).padStart(2, "0")}:${String(nextM).padStart(2, "0")}`;
}

/** "07:30" -> 450 (minutes since midnight). */
export function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/** 450 -> "07:30", wrapping into a single 0–1439 day. */
export function minutesToTime(minutes: number): string {
  const wrapped = ((minutes % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

const QUOTES: string[] = [
  "Small daily improvements are the key to staggering long-term results.",
  "Focus on being productive instead of busy.",
  "The way to get started is to quit talking and begin doing.",
  "You don't have to see the whole staircase, just take the first step.",
  "Simplicity is the ultimate sophistication.",
  "Do the one thing you fear, and the fear disappears.",
  "What gets measured gets managed — what gets reflected on gets better.",
  "One day or day one. You decide.",
  "Progress, not perfection.",
  "Slow is smooth, and smooth is fast.",
];

export function getQuoteOfTheDay(d: Date = new Date()): string {
  const start = new Date(d.getFullYear(), 0, 0);
  const diff = d.getTime() - start.getTime();
  const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
  return QUOTES[dayOfYear % QUOTES.length];
}

let idCounter = 0;
export function makeId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now()}-${idCounter}`;
}