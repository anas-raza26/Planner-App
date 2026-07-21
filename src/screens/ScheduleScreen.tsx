import React, { useCallback, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { DailyPlan, ScheduleBlock, Weekday, WeeklyScheduleBlock } from "../core/types";
import { getTodayKey, formatFriendlyDate, makeId, addHoursToTime, getWeekdayKey } from "../core/dateHelpers";
import { emptyPlan, loadPlan, saveAndArchive } from "../core/planLogic";
import { loadWeeklySchedule, saveWeeklySchedule, getBlocksForDay, WEEKDAY_ORDER, WEEKDAY_META } from "../core/weeklySchedule";
import { requestNotificationPermission, syncBlockReminder, cancelBlockReminder } from "../core/notifications";
import { COLORS } from "../core/constants";
import { ScheduleBlockRow } from "../components/ScheduleBlockRow";
import { WeeklyBlockRow } from "../components/WeeklyBlockRow";
import { CopyToDaysModal } from "../components/CopyToDaysModal";

/* ------------------------------------------------------------------ *
 *  Schedule — two modes, one segmented control:
 *
 *   "Today"      — the existing per-date blocks (plan.schedule), PLUS
 *                   a read-only list of today's PERMANENT commitments
 *                   pulled from the weekly schedule for context. The
 *                   "+ Add time block" button now starts after
 *                   whichever ends latest — permanent OR day-specific
 *                   — so new blocks continue the timeline correctly
 *                   around fixed classes.
 *
 *   "This Week"  — the permanent Mon–Sun schedule (e.g. classes).
 *                   Repeats every week until you edit it here. This
 *                   is the "set it once" layer; day-specific blocks
 *                   in Today mode are for whatever's left over.
 * ------------------------------------------------------------------ */

type Mode = "today" | "week";

export default function ScheduleScreen() {
  const todayKey = useMemo(() => getTodayKey(), []);
  const todayWeekday = useMemo(() => getWeekdayKey(todayKey), [todayKey]);
  const friendlyDate = useMemo(() => formatFriendlyDate(todayKey), [todayKey]);

  const [mode, setMode] = useState<Mode>("today");

  const [plan, setPlan] = useState<DailyPlan>(() => emptyPlan(todayKey));
  const [weeklyBlocks, setWeeklyBlocks] = useState<WeeklyScheduleBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [savedPulse, setSavedPulse] = useState(false);
  const [copyingBlock, setCopyingBlock] = useState<WeeklyScheduleBlock | null>(null);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        const [loadedPlan, loadedWeekly] = await Promise.all([loadPlan(todayKey), loadWeeklySchedule()]);
        if (!cancelled) {
          setPlan(loadedPlan);
          setWeeklyBlocks(loadedWeekly);
          setLoading(false);
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [todayKey])
  );

  const pulseSaved = () => {
    setSavedPulse(true);
    setTimeout(() => setSavedPulse(false), 1200);
  };

  /* ------------------------- Today mode ------------------------- */

  const todaysPermanentBlocks = getBlocksForDay(weeklyBlocks, todayWeekday);

  const persistPlan = async (next: DailyPlan) => {
    setPlan(next);
    await saveAndArchive(next);
    pulseSaved();
  };

  const addDayBlock = () => {
    // Start after whichever ends latest — permanent commitments today
    // OR already-added day-specific blocks — so the timeline stays
    // continuous instead of dropping a conflicting 9–10 block.
    const allEnds = [...todaysPermanentBlocks.map((b) => b.end), ...plan.schedule.map((b) => b.end)];
    const latestEnd = allEnds.reduce((latest, end) => (end > latest ? end : latest), "09:00");
    const start = allEnds.length === 0 ? "09:00" : latestEnd;
    const end = addHoursToTime(start, 1);
    const newBlock: ScheduleBlock = { id: makeId("block"), start, end, label: "" };
    persistPlan({ ...plan, schedule: [...plan.schedule, newBlock] });
  };

  const updateDayBlock = (id: string, next: ScheduleBlock) => {
    persistPlan({ ...plan, schedule: plan.schedule.map((b) => (b.id === id ? next : b)) });
  };

  const removeDayBlock = (id: string) => {
    persistPlan({ ...plan, schedule: plan.schedule.filter((b) => b.id !== id) });
  };

  /* ------------------------- Week mode ------------------------- */

  const persistWeekly = async (next: WeeklyScheduleBlock[]) => {
    setWeeklyBlocks(next);
    await saveWeeklySchedule(next);
    pulseSaved();
  };

  const addWeeklyBlock = (day: Weekday) => {
    const dayBlocks = getBlocksForDay(weeklyBlocks, day);
    const latestEnd = dayBlocks.reduce((latest, b) => (b.end > latest ? b.end : latest), "09:00");
    const start = dayBlocks.length === 0 ? "09:00" : latestEnd;
    const end = addHoursToTime(start, 1);
    const newBlock: WeeklyScheduleBlock = { id: makeId("wblock"), day, start, end, label: "" };
    persistWeekly([...weeklyBlocks, newBlock]);
  };

  const updateWeeklyBlock = async (id: string, next: WeeklyScheduleBlock) => {
    persistWeekly(weeklyBlocks.map((b) => (b.id === id ? next : b)));
    const granted = await requestNotificationPermission();
    if (granted) await syncBlockReminder(next);
  };

  const removeWeeklyBlock = (id: string) => {
    persistWeekly(weeklyBlocks.filter((b) => b.id !== id));
    cancelBlockReminder(id);
  };

  const handleCopyConfirm = async (days: Weekday[]) => {
    if (!copyingBlock) return;
    const copies: WeeklyScheduleBlock[] = days.map((day) => ({
      id: makeId("wblock"),
      day,
      start: copyingBlock.start,
      end: copyingBlock.end,
      label: copyingBlock.label,
      reminderMinutesBefore: copyingBlock.reminderMinutesBefore ?? null,
    }));
    persistWeekly([...weeklyBlocks, ...copies]);
    setCopyingBlock(null);

    if (copyingBlock.reminderMinutesBefore) {
      const granted = await requestNotificationPermission();
      if (granted) {
        for (const copy of copies) {
          await syncBlockReminder(copy);
        }
      }
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Loading schedule…</Text>
      </View>
    );
  }

  const sortedDayBlocks = [...plan.schedule].sort((a, b) => a.start.localeCompare(b.start));

  return (
    <>
      <ScrollView contentContainerStyle={styles.scroll}>
      <View style={styles.header}>
        <Text style={styles.title}>Schedule</Text>
        {savedPulse && (
          <View style={styles.savedBadge}>
            <Text style={styles.savedText}>✓ Saved</Text>
          </View>
        )}
      </View>

      <View style={styles.modeRow}>
        <Pressable onPress={() => setMode("today")} style={[styles.modeBtn, mode === "today" && styles.modeBtnActive]}>
          <Text style={[styles.modeBtnText, mode === "today" && styles.modeBtnTextActive]}>Today</Text>
        </Pressable>
        <Pressable onPress={() => setMode("week")} style={[styles.modeBtn, mode === "week" && styles.modeBtnActive]}>
          <Text style={[styles.modeBtnText, mode === "week" && styles.modeBtnTextActive]}>This Week (permanent)</Text>
        </Pressable>
      </View>

      {mode === "today" ? (
        <>
          <Text style={styles.eyebrow}>Today: {friendlyDate}</Text>

          {todaysPermanentBlocks.length > 0 && (
            <View style={styles.permanentSection}>
              <Text style={styles.permanentTitle}>📌 Fixed for today</Text>
              <View style={styles.list}>
                {todaysPermanentBlocks.map((b) => (
                  <View key={b.id} style={styles.permanentRow}>
                    <Text style={styles.permanentTime}>
                      {b.start}–{b.end}
                    </Text>
                    <Text style={styles.permanentLabel} numberOfLines={1}>
                      {b.label || "(untitled)"}
                    </Text>
                  </View>
                ))}
              </View>
              <Text style={styles.permanentHint}>Edit these under "This Week (permanent)" above.</Text>
            </View>
          )}

          <Text style={styles.sectionSubtitle}>Everything else for today — add around your fixed commitments.</Text>
          <View style={styles.list}>
            {sortedDayBlocks.length === 0 && <Text style={styles.emptyText}>No time blocks yet.</Text>}
            {sortedDayBlocks.map((b) => (
              <ScheduleBlockRow key={b.id} block={b} onChange={(next) => updateDayBlock(b.id, next)} onRemove={() => removeDayBlock(b.id)} />
            ))}
          </View>
          <Pressable style={styles.addButton} onPress={addDayBlock}>
            <Text style={styles.addButtonText}>+ Add time block</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Text style={styles.sectionSubtitle}>
            Set your recurring weekly commitments (classes, standing meetings) once — they repeat every week until you edit
            them here.
          </Text>
          {WEEKDAY_ORDER.map((day) => {
            const dayBlocks = getBlocksForDay(weeklyBlocks, day);
            return (
              <View key={day} style={styles.daySection}>
                <Text style={styles.dayTitle}>{WEEKDAY_META[day].label}</Text>
                <View style={styles.list}>
                  {dayBlocks.length === 0 && <Text style={styles.emptyText}>Nothing set for {WEEKDAY_META[day].short}.</Text>}
                  {dayBlocks.map((b) => (
                    <WeeklyBlockRow
                      key={b.id}
                      block={b}
                      onChange={(next) => updateWeeklyBlock(b.id, next)}
                      onRemove={() => removeWeeklyBlock(b.id)}
                      onCopy={() => setCopyingBlock(b)}
                    />
                  ))}
                </View>
                <Pressable style={styles.addSmallButton} onPress={() => addWeeklyBlock(day)}>
                  <Text style={styles.addSmallButtonText}>+ Add to {WEEKDAY_META[day].short}</Text>
                </Pressable>
              </View>
            );
          })}
        </>
      )}
      </ScrollView>

      <CopyToDaysModal
        visible={!!copyingBlock}
        sourceDay={copyingBlock?.day ?? null}
        blockLabel={copyingBlock?.label ?? ""}
        onClose={() => setCopyingBlock(null)}
        onConfirm={handleCopyConfirm}
      />
    </>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.bg },
  muted: { color: COLORS.muted },
  scroll: {
    backgroundColor: COLORS.bg,
    padding: 16,
    paddingBottom: 40,
  },
  header: {
    alignItems: "center",
    marginBottom: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.text,
  },
  savedBadge: {
    marginTop: 8,
    backgroundColor: "#eef6f0",
    borderWidth: 1,
    borderColor: "#cfe6d6",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  savedText: {
    fontSize: 11,
    color: "#3f7a56",
    fontWeight: "600",
  },
  modeRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  modeBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: "center",
  },
  modeBtnActive: {
    backgroundColor: COLORS.accentBg,
    borderColor: COLORS.accentBorder,
  },
  modeBtnText: {
    fontSize: 12.5,
    fontWeight: "500",
    color: COLORS.muted,
  },
  modeBtnTextActive: {
    color: COLORS.accent,
  },
  eyebrow: {
    fontSize: 11,
    letterSpacing: 1.5,
    textTransform: "uppercase",
    color: COLORS.muted,
    marginBottom: 12,
    textAlign: "center",
  },
  permanentSection: {
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    backgroundColor: COLORS.accentBg,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  permanentTitle: {
    fontSize: 12.5,
    fontWeight: "600",
    color: COLORS.accent,
    marginBottom: 8,
  },
  permanentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  permanentTime: {
    fontSize: 12,
    color: COLORS.accent,
    fontVariant: ["tabular-nums"],
  },
  permanentLabel: {
    flex: 1,
    fontSize: 12.5,
    color: COLORS.text,
  },
  permanentHint: {
    marginTop: 4,
    fontSize: 10.5,
    fontStyle: "italic",
    color: "#b8763f",
  },
  sectionSubtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginBottom: 12,
  },
  list: {
    gap: 10,
  },
  emptyText: {
    fontSize: 13,
    fontStyle: "italic",
    color: COLORS.faint,
  },
  addButton: {
    marginTop: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#d8c9ae",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  addButtonText: {
    color: COLORS.accent,
    fontSize: 14,
    fontWeight: "600",
  },
  daySection: {
    marginBottom: 18,
  },
  dayTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.text,
    marginBottom: 8,
  },
  addSmallButton: {
    marginTop: 8,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#d8c9ae",
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: "center",
  },
  addSmallButtonText: {
    color: COLORS.accent,
    fontSize: 12.5,
    fontWeight: "600",
  },
});