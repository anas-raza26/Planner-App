import { Task } from "./types";
import { getDateKeyOffset, makeId, nowTimeString } from "./dateHelpers";
import { getJSON, setJSON } from "./storage";
import { loadPlan, savePlan, taskHasContent } from "./planLogic";
import { getStatus } from "./constants";

const MIGRATED_PREFIX = "daily-planner:migrated:";

/**
 * Any task from yesterday that ISN'T Completed gets copied into
 * today's task list — Remaining (0%), Started, and Half-finished all
 * count as backlog. Only a task actually finished (100%) is left
 * behind. Guarded by a "migrated" flag in storage so it only runs
 * once per day, even if the app is reopened multiple times.
 *
 * (Previously this only caught tasks still at exactly 0% — a task you
 * started but didn't finish yesterday would silently vanish instead
 * of carrying forward. Fixed by checking status instead of raw 0%.)
 */
export async function migrateBacklogIfNeeded(todayKey: string): Promise<number> {
  const migratedKey = MIGRATED_PREFIX + todayKey;
  const alreadyMigrated = await getJSON<boolean>(migratedKey);
  if (alreadyMigrated) return 0;

  // Mark done immediately so this never re-runs today, even if the
  // rest of this function throws or the app is closed mid-way.
  await setJSON(migratedKey, true);

  const yesterdayKey = getDateKeyOffset(-1);
  const yesterdayPlan = await loadPlan(yesterdayKey);
  const unfinished = yesterdayPlan.tasks.filter((t) => taskHasContent(t) && getStatus(t.progress) !== "completed");
  if (unfinished.length === 0) return 0;

  const today = await loadPlan(todayKey);
  const carried: Task[] = unfinished.map((t) => ({
    id: makeId("task"),
    text: t.text,
    category: t.category,
    progress: 0,
    createdAt: nowTimeString(),
    carriedFrom: t.carriedFrom || yesterdayKey,
  }));

  await savePlan({ ...today, tasks: [...carried, ...today.tasks] });
  return carried.length;
}