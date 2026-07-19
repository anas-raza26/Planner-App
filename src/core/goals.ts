import { Goal, GoalType } from "./types";
import { getJSON, setJSON } from "./storage";

export const GOALS_KEY = "daily-planner:goals";

const VALID_TYPES: GoalType[] = ["daily", "weekly", "monthly"];

/** Fills in safe defaults for any field that might be missing on a
 *  goal saved by an older version of the app — e.g. goalType didn't
 *  exist until later, so goals created before that update have none. */
function normalizeGoal(raw: Partial<Goal>): Goal {
  return {
    id: raw.id || "",
    topic: raw.topic || "",
    goalType: VALID_TYPES.includes(raw.goalType as GoalType) ? (raw.goalType as GoalType) : "daily",
    createdDate: raw.createdDate || "",
    dueDate: raw.dueDate || "",
    completed: !!raw.completed,
  };
}

export async function loadGoals(): Promise<Goal[]> {
  const data = await getJSON<Partial<Goal>[]>(GOALS_KEY);
  if (!Array.isArray(data)) return [];
  return data.map(normalizeGoal);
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