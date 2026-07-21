import * as Notifications from "expo-notifications";

import { Goal, Weekday, WeeklyScheduleBlock } from "./types";
import { daysBetween, getTodayKey, timeToMinutes, minutesToTime } from "./dateHelpers";
import { getJSON, setJSON } from "./storage";

/* ------------------------------------------------------------------ *
 *  Daily goal reminder — a LOCAL notification (no server, no push
 *  service needed). Local notifications work fine in Expo Go; only
 *  remote/push notifications require a development build.
 *
 *  How it works:
 *   - "Goals needing attention" = not completed, due within 3 days
 *     (today, tomorrow, the day after, or overdue). This is the
 *     "goal backlog" — the same idea as unstarted tasks backlogging
 *     to tomorrow, just for goals nearing their deadline.
 *   - One daily notification, fixed identifier so we can always find
 *     and cancel/replace it (no need to track a returned ID).
 *   - The OS trigger fires at a fixed clock time every day — it can't
 *     recompute its own message. So we CANCEL + RESCHEDULE with fresh
 *     content any time goals change or the reminder time is edited.
 *     In practice: call rescheduleGoalReminder() from the Goals screen
 *     whenever its goal list changes. The message will be as fresh as
 *     the last time you opened/edited Goals — not perfectly live, but
 *     good enough for a first version.
 * ------------------------------------------------------------------ */

const REMINDER_TIME_KEY = "daily-planner:reminder-time";
const REMINDER_ID = "daily-planner-goal-reminder";
const DEFAULT_REMINDER_TIME = "18:00";
const ATTENTION_WINDOW_DAYS = 3;

// Foreground behavior: show the notification even while the app is
// open. Current expo-notifications requires shouldShowBanner and
// shouldShowList explicitly — the older single shouldShowAlert field
// was replaced by these two (a breaking change in the library, not
// something specific to this app).
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function loadReminderTime(): Promise<string> {
  const t = await getJSON<string>(REMINDER_TIME_KEY);
  return t || DEFAULT_REMINDER_TIME;
}

export async function saveReminderTime(time: string): Promise<void> {
  await setJSON(REMINDER_TIME_KEY, time);
}

// In-memory cache for the session — permission status essentially
// never changes between one goal edit and the next, but
// requestNotificationPermission() used to get called on every single
// goal add/toggle/remove/reminder-time change (see GoalsScreen.tsx),
// each one hitting the native permissions bridge for no reason. Now
// it's checked once per app session; null means "not checked yet."
let cachedPermissionGranted: boolean | null = null;

export async function requestNotificationPermission(): Promise<boolean> {
  if (cachedPermissionGranted !== null) return cachedPermissionGranted;

  const current = await Notifications.getPermissionsAsync();
  if (current.status === "granted") {
    cachedPermissionGranted = true;
    return true;
  }
  const requested = await Notifications.requestPermissionsAsync();
  cachedPermissionGranted = requested.status === "granted";
  return cachedPermissionGranted;
}

/** Goals due within the next 3 days (inclusive of today, and including
 *  anything already overdue) that aren't completed yet. */
export function getGoalsNeedingAttention(goals: Goal[], todayKey: string = getTodayKey()): Goal[] {
  return goals.filter((g) => !g.completed && daysBetween(todayKey, g.dueDate) <= ATTENTION_WINDOW_DAYS);
}

/** Cancels any existing reminder and schedules a fresh daily one at
 *  `time` ("HH:MM"), with a message reflecting goals currently due
 *  soon. If nothing is due soon, no notification is scheduled at all
 *  (nothing to remind about). */
export async function rescheduleGoalReminder(time: string, goals: Goal[]): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(REMINDER_ID).catch(() => {
    // fine if there was nothing scheduled yet
  });

  const attention = getGoalsNeedingAttention(goals);
  if (attention.length === 0) return;

  const [hour, minute] = time.split(":").map(Number);
  const body =
    attention.length === 1
      ? `"${attention[0].topic}" is due soon — check your Goals tab.`
      : `${attention.length} goals are due within ${ATTENTION_WINDOW_DAYS} days — check your Goals tab.`;

  await Notifications.scheduleNotificationAsync({
    identifier: REMINDER_ID,
    content: { title: "Goals need attention", body },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });
}

/* ------------------------- Schedule block reminders --------------------- *
 * "Notify me 10 minutes before this class" — one recurring WEEKLY
 * notification per permanent schedule block that has a reminder set.
 * Each block gets its own stable identifier (schedule-reminder-<id>),
 * so blocks can be added/edited/removed independently without
 * disturbing each other's reminders or the goal reminder above.
 * ------------------------------------------------------------------ */

// expo-notifications' WEEKLY trigger uses 1–7 for weekday, with
// 1 = Sunday (NOT 1 = Monday) — different from this app's own
// Weekday strings, so this maps between the two explicitly.
const WEEKDAY_TO_EXPO_NUMBER: Record<Weekday, number> = {
  sunday: 1,
  monday: 2,
  tuesday: 3,
  wednesday: 4,
  thursday: 5,
  friday: 6,
  saturday: 7,
};

function blockReminderId(blockId: string): string {
  return `schedule-reminder-${blockId}`;
}

/** Cancels any existing reminder for this block, then — if it has
 *  reminderMinutesBefore set — schedules a fresh recurring weekly one.
 *  Call this any time a block is added, edited, or removed; it's safe
 *  to call even when there's nothing to schedule (reminder "off"). */
export async function syncBlockReminder(block: WeeklyScheduleBlock): Promise<void> {
  const id = blockReminderId(block.id);
  await Notifications.cancelScheduledNotificationAsync(id).catch(() => {
    // fine if there was nothing scheduled yet
  });

  if (!block.reminderMinutesBefore) return; // reminder is off

  const reminderMinutes = timeToMinutes(block.start) - block.reminderMinutesBefore;
  const reminderTime = minutesToTime(reminderMinutes); // wraps correctly even if it crosses midnight
  const [hour, minute] = reminderTime.split(":").map(Number);

  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: {
      title: block.label || "Upcoming commitment",
      body: `Starts in ${block.reminderMinutesBefore} minutes (${block.start})`,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday: WEEKDAY_TO_EXPO_NUMBER[block.day],
      hour,
      minute,
    },
  });
}

export async function cancelBlockReminder(blockId: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(blockReminderId(blockId)).catch(() => {
    // fine if there was nothing scheduled
  });
}