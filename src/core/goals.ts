import { Goal } from "./types";
import { getJSON, setJSON } from "./storage";

export const GOALS_KEY = "daily-planner:goals";

export async function loadGoals(): Promise<Goal[]> {
  const data = await getJSON<Goal[]>(GOALS_KEY);
  return Array.isArray(data) ? data : [];
}

export async function saveGoals(goals: Goal[]): Promise<void> {
  await setJSON(GOALS_KEY, goals);
}

/** Goals whose due date falls within "YYYY-MM" — used by Monthly
 *  Review so goals due this month show up alongside daily tasks. */
export async function getGoalsDueInMonth(monthPrefix: string): Promise<Goal[]> {
  const goals = await loadGoals();
  return goals.filter((g) => g.dueDate.startsWith(monthPrefix)).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}