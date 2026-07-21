/* ------------------------------------------------------------------ *
 *  Shared types — copied over from the web app unchanged.
 *  No React, no DOM, no storage calls here. Just data shapes.
 * ------------------------------------------------------------------ */

export type TaskCategory = "study" | "physical" | "other";
export type TaskStatus = "remaining" | "started" | "half" | "completed";

export interface Task {
  id: string;
  text: string;
  category: TaskCategory;
  progress: number; // 0–100
  createdAt: string; // "07:14"
  carriedFrom?: string; // date string, set if auto-backlogged
}

export type Weekday = "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";

/** A one-off timed block for a single specific date — today's "Day
 *  Schedule". Separate from WeeklyScheduleBlock, which repeats every
 *  week on the same weekday until edited. */
export interface ScheduleBlock {
  id: string;
  start: string; // "07:00"
  end: string; // "08:00"
  label: string;
}

/** A recurring commitment (e.g. a class) that repeats every week on
 *  the same weekday, until edited — the "permanent" schedule. */
export interface WeeklyScheduleBlock {
  id: string;
  day: Weekday;
  start: string; // "07:00"
  end: string; // "08:00"
  label: string;
  reminderMinutesBefore?: number | null; // e.g. 10 = notify 10 min before start; null/undefined = no reminder
}

export interface DailyPlan {
  date: string; // YYYY-MM-DD
  tasks: Task[];
  schedule: ScheduleBlock[];
  learn: string;
  improve: string;
  wentWell: string;
  couldBeBetter: string;
}

export type GoalType = "daily" | "weekly" | "monthly";

export interface Goal {
  id: string;
  topic: string;
  goalType: GoalType;
  createdDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  completed: boolean;
}

export interface StreakData {
  count: number;
  lastSavedDate: string; // YYYY-MM-DD
}

export interface QuizQuestion {
  id: string;
  topic: string;
  question: string;
}

/** A saved, reusable task — "Read for 30 min", "Gym", etc. — that can
 *  be added to today's Morning Plan in one tap instead of retyping it
 *  every day. Independent of any specific day's plan. */
export interface TaskTemplate {
  id: string;
  text: string;
  category: TaskCategory;
}