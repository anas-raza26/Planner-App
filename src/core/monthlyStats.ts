import { TaskCategory, TaskStatus } from "./types";
import { loadArchivedPlansForMonth, taskHasContent } from "./planLogic";
import { getStatus } from "./constants";

export interface MonthlyEntry {
  date: string;
  text: string;
  category: TaskCategory;
  status: TaskStatus;
}

export interface MonthlyStats {
  completed: MonthlyEntry[];
  remaining: MonthlyEntry[];
  byCategory: Record<TaskCategory, { completed: number; remaining: number }>;
}

export async function getMonthlyStats(monthPrefix: string): Promise<MonthlyStats> {
  const plans = await loadArchivedPlansForMonth(monthPrefix);
  const completed: MonthlyEntry[] = [];
  const remaining: MonthlyEntry[] = [];
  const byCategory: MonthlyStats["byCategory"] = {
    study: { completed: 0, remaining: 0 },
    physical: { completed: 0, remaining: 0 },
    other: { completed: 0, remaining: 0 },
  };

  plans.forEach((plan) => {
    plan.tasks.forEach((t) => {
      if (!taskHasContent(t)) return;
      const status = getStatus(t.progress);
      const entry: MonthlyEntry = { date: plan.date, text: t.text, category: t.category, status };
      if (status === "completed") {
        completed.push(entry);
        byCategory[t.category].completed += 1;
      } else {
        remaining.push(entry);
        byCategory[t.category].remaining += 1;
      }
    });
  });

  return { completed, remaining, byCategory };
}