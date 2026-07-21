import { DailyPlan, Task } from "./types";
import { makeId, nowTimeString } from "./dateHelpers";
import { getJSON, setJSON, getManyJSON, getKeysWithPrefix } from "./storage";

/* ------------------------------------------------------------------ *
 *  Plan logic — the rules are IDENTICAL to the web app:
 *    - a task only "counts" if its text is non-empty
 *    - a plan only gets saved if it has real content
 *    - defaults (emptyTask/emptyPlan) look exactly the same
 *
 *  loadPlan()/savePlan() are async (AsyncStorage), same as before.
 *
 *  NEW: a separate "archive" layer.
 *
 *    STORAGE_PREFIX  → the LIVE, editable plan (what Today/Schedule
 *                       read and write). This is what "Clear today"
 *                       resets to empty.
 *    ARCHIVE_PREFIX   → a snapshot written every time you genuinely
 *                       save (via saveAndArchive), and NEVER touched
 *                       by Clear. Week View, Monthly Review, and the
 *                       quiz's study-topic list all read from here
 *                       instead of the live plan — so clearing your
 *                       working day doesn't erase what you already
 *                       accomplished from your history.
 *
 *  Screens that let you EDIT today call saveAndArchive() on every
 *  save. Clear Today calls plain savePlan() with an empty plan —
 *  skipping the archive on purpose, so the last real snapshot stays.
 * ------------------------------------------------------------------ */

export const STORAGE_PREFIX = "daily-planner:plan:";
export const ARCHIVE_PREFIX = "daily-planner:archive:";
const ARCHIVE_INDEX_KEY = "daily-planner:archive-index";
const ARCHIVE_INDEX_BUILT_KEY = "daily-planner:archive-index-built";

export function emptyTask(): Task {
  return { id: makeId("task"), text: "", category: "other", progress: 0, createdAt: nowTimeString() };
}

export function emptyPlan(dateKey: string): DailyPlan {
  return { date: dateKey, tasks: [], schedule: [], learn: "", improve: "", wentWell: "", couldBeBetter: "" };
}

export function taskHasContent(t: Task): boolean {
  return t.text.trim().length > 0;
}

export function planHasContent(plan: DailyPlan): boolean {
  return (
    plan.tasks.some(taskHasContent) ||
    plan.schedule.some((b) => b.label.trim().length > 0) ||
    plan.learn.trim().length > 0 ||
    plan.improve.trim().length > 0 ||
    plan.wentWell.trim().length > 0 ||
    plan.couldBeBetter.trim().length > 0
  );
}

/** Shared shape-normalizer, used everywhere a raw stored value gets
 *  turned back into a proper DailyPlan (live loads, archive loads,
 *  and both "for month" / "all" bulk reads). */
function normalizePlan(dateKey: string, parsed: Partial<DailyPlan> | null): DailyPlan {
  if (!parsed) return emptyPlan(dateKey);
  return {
    date: dateKey,
    tasks: Array.isArray(parsed.tasks) ? (parsed.tasks as Task[]) : [],
    schedule: Array.isArray(parsed.schedule) ? parsed.schedule : [],
    learn: parsed.learn || "",
    improve: parsed.improve || "",
    wentWell: parsed.wentWell || "",
    couldBeBetter: parsed.couldBeBetter || "",
  };
}

/* --------------------------- Live plan --------------------------- */

export async function loadPlan(dateKey: string): Promise<DailyPlan> {
  const parsed = await getJSON<Partial<DailyPlan>>(STORAGE_PREFIX + dateKey);
  return normalizePlan(dateKey, parsed);
}

/** Writes only the live/editable plan. Used by Clear Today on purpose —
 *  it does NOT touch the archive, so history survives a clear. */
export async function savePlan(plan: DailyPlan): Promise<void> {
  await setJSON(STORAGE_PREFIX + plan.date, plan);
}

/* ---------------------------- Archive ----------------------------- */

/** A small, sorted array of every date that has an archive entry —
 *  e.g. ["2026-01-03", "2026-01-05", ...]. Kept in ONE key, updated
 *  whenever archiveDay() runs, so the bulk readers below never have
 *  to call AsyncStorage.getAllKeys() (which scans every key the app
 *  has ever written — plans, migrated-flags, goals, streak, all of
 *  it — and gets slower the longer you use the app). Reading this one
 *  small array instead is effectively constant-time by comparison. */
async function loadArchiveIndex(): Promise<string[]> {
  const alreadyBuilt = await getJSON<boolean>(ARCHIVE_INDEX_BUILT_KEY);
  if (!alreadyBuilt) {
    // One-time migration: anyone who archived days before this index
    // existed needs those dates backfilled, or their history would
    // silently vanish from Week View / Monthly Review / the quiz —
    // same class of bug as the missing-goalType crash. This full scan
    // only ever runs once per install; every read after this uses the
    // fast index path below.
    const keys = await getKeysWithPrefix(ARCHIVE_PREFIX);
    const dates = keys.map((k) => k.slice(ARCHIVE_PREFIX.length)).sort();
    await setJSON(ARCHIVE_INDEX_KEY, dates);
    await setJSON(ARCHIVE_INDEX_BUILT_KEY, true);
    return dates;
  }
  const index = await getJSON<string[]>(ARCHIVE_INDEX_KEY);
  return Array.isArray(index) ? index : [];
}

async function addToArchiveIndex(dateKey: string): Promise<void> {
  const index = await loadArchiveIndex();
  if (index.includes(dateKey)) return;
  const next = [...index, dateKey].sort();
  await setJSON(ARCHIVE_INDEX_KEY, next);
}

/** Snapshot into the archive. Skipped for empty plans so clearing (or
 *  never having typed anything) doesn't create a pointless entry. */
export async function archiveDay(plan: DailyPlan): Promise<void> {
  if (!planHasContent(plan)) return;
  await setJSON(ARCHIVE_PREFIX + plan.date, plan);
  await addToArchiveIndex(plan.date);
}

/** The normal "I edited today's plan" save path: writes the live plan
 *  AND updates the archive snapshot. Use this from Today/Schedule
 *  screens. Do NOT use this for Clear Today. */
export async function saveAndArchive(plan: DailyPlan): Promise<void> {
  await savePlan(plan);
  await archiveDay(plan);
}

export async function loadArchivedPlan(dateKey: string): Promise<DailyPlan> {
  const parsed = await getJSON<Partial<DailyPlan>>(ARCHIVE_PREFIX + dateKey);
  return normalizePlan(dateKey, parsed);
}

/** Every archived plan whose date falls within "YYYY-MM". Used by
 *  Week View, Free Time, and Monthly Review — survives Clear Today.
 *  Reads the index first, then only fetches the specific keys that
 *  actually fall in this month — no full-keyspace scan. */
export async function loadArchivedPlansForMonth(monthPrefix: string): Promise<DailyPlan[]> {
  const index = await loadArchiveIndex();
  const datesThisMonth = index.filter((d) => d.startsWith(monthPrefix));
  if (datesThisMonth.length === 0) return [];

  const keys = datesThisMonth.map((d) => ARCHIVE_PREFIX + d);
  const entries = await getManyJSON<Partial<DailyPlan>>(keys);
  const plans = entries.map(({ key, value }) => normalizePlan(key.slice(ARCHIVE_PREFIX.length), value));
  return plans.sort((a, b) => a.date.localeCompare(b.date));
}

/** Every archived plan, regardless of month — used for the quiz's
 *  study-topic list, so old topics stay searchable even after a clear.
 *  Same index-based approach as loadArchivedPlansForMonth(). */
export async function loadAllArchivedPlans(): Promise<DailyPlan[]> {
  const index = await loadArchiveIndex();
  if (index.length === 0) return [];

  const keys = index.map((d) => ARCHIVE_PREFIX + d);
  const entries = await getManyJSON<Partial<DailyPlan>>(keys);
  return entries.map(({ key, value }) => normalizePlan(key.slice(ARCHIVE_PREFIX.length), value));
}