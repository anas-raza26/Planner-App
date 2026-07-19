import React, { useCallback, useEffect, useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { Goal, GoalType } from "../core/types";
import { getTodayKey, addDaysToKey, makeId } from "../core/dateHelpers";
import { loadGoals, saveGoals } from "../core/goals";
import {
  getGoalsNeedingAttention,
  loadReminderTime,
  requestNotificationPermission,
  rescheduleGoalReminder,
  saveReminderTime,
} from "../core/notifications";
import { COLORS } from "../core/constants";
import { DateField } from "../components/DateField";
import { GoalRow } from "../components/GoalRow";
import { TimeField } from "../components/TimeField";

/* ------------------------------------------------------------------ *
 *  Goals — now grouped into three sections by time horizon:
 *  Daily / Weekly / Monthly. The goalType you pick when adding a goal
 *  both labels it AND drives which quick-preset due dates make sense
 *  (a "daily" goal offers 1–7 days out; a "monthly" goal offers
 *  30/60/90 days out). "By date" is always available as an override.
 * ------------------------------------------------------------------ */

const TYPE_OPTIONS: { value: GoalType; label: string; icon: string }[] = [
  { value: "daily", label: "Daily", icon: "☀️" },
  { value: "weekly", label: "Weekly", icon: "📆" },
  { value: "monthly", label: "Monthly", icon: "🗓️" },
];

const PRESETS_BY_TYPE: Record<GoalType, number[]> = {
  daily: [1, 2, 3, 5, 7],
  weekly: [7, 14, 21, 28],
  monthly: [30, 60, 90],
};

export default function GoalsScreen() {
  const todayKey = useMemo(() => getTodayKey(), []);

  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [reminderTime, setReminderTime] = useState("18:00");

  const [topic, setTopic] = useState("");
  const [goalType, setGoalType] = useState<GoalType>("daily");
  const [dueMode, setDueMode] = useState<"preset" | "date">("preset");
  const [presetDays, setPresetDays] = useState(1);
  const [customDate, setCustomDate] = useState("");

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        const [loadedGoals, loadedTime] = await Promise.all([loadGoals(), loadReminderTime()]);
        if (!cancelled) {
          setGoals(loadedGoals);
          setReminderTime(loadedTime);
          setLoading(false);
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [])
  );

  // Keep the daily reminder in sync with whatever's currently due soon.
  // Reschedules (cancel + recreate) any time the goal list or the
  // reminder time changes — see notifications.ts for why this can't
  // just "know" the latest state on its own.
  useEffect(() => {
    if (loading) return;
    (async () => {
      const granted = await requestNotificationPermission();
      if (granted) await rescheduleGoalReminder(reminderTime, goals);
    })();
  }, [goals, reminderTime, loading]);

  const attention = useMemo(() => getGoalsNeedingAttention(goals, todayKey), [goals, todayKey]);

  const handleReminderTimeChange = async (time: string) => {
    setReminderTime(time);
    await saveReminderTime(time);
  };

  const persist = async (next: Goal[]) => {
    setGoals(next);
    await saveGoals(next);
  };

  const handleTypeChange = (type: GoalType) => {
    setGoalType(type);
    setPresetDays(PRESETS_BY_TYPE[type][0]); // reset to a sensible default for the new type
  };

  const addGoal = () => {
    if (!topic.trim()) return;
    if (dueMode === "date" && !customDate) return;
    const dueDate = dueMode === "preset" ? addDaysToKey(todayKey, presetDays) : customDate;
    const goal: Goal = { id: makeId("goal"), topic: topic.trim(), goalType, createdDate: todayKey, dueDate, completed: false };
    persist([...goals, goal]);
    setTopic("");
    setCustomDate("");
  };

  const toggleGoal = (id: string) => persist(goals.map((g) => (g.id === id ? { ...g, completed: !g.completed } : g)));
  const removeGoal = (id: string) => persist(goals.filter((g) => g.id !== id));

  const canAdd = topic.trim().length > 0 && !(dueMode === "date" && !customDate);

  const grouped = useMemo(() => {
    const byType: Record<GoalType, Goal[]> = { daily: [], weekly: [], monthly: [] };
    [...goals]
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .forEach((g) => byType[g.goalType].push(g));
    return byType;
  }, [goals]);

  if (loading) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Loading goals…</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.title}>Goals</Text>
          <Text style={styles.subtitle}>Set a topic, a type, and a deadline — e.g. "Finish algebra chapter" as a weekly goal.</Text>
        </View>

        <View style={styles.reminderRow}>
          <Text style={styles.reminderLabel}>🔔 Daily reminder time</Text>
          <TimeField value={reminderTime} onChange={handleReminderTimeChange} />
        </View>
        <Text style={styles.reminderHint}>
          Once a day at this time, you'll get a notification if any goal is due within 3 days (or overdue).
        </Text>

        {attention.length > 0 && (
          <View style={styles.attentionCard}>
            <Text style={styles.attentionTitle}>⚠️ Needs attention ({attention.length})</Text>
            <View style={styles.list}>
              {attention.map((g) => (
                <GoalRow key={g.id} goal={g} todayKey={todayKey} onToggle={() => toggleGoal(g.id)} onRemove={() => removeGoal(g.id)} showTypeBadge />
              ))}
            </View>
          </View>
        )}

        <View style={styles.formCard}>
          <TextInput
            value={topic}
            onChangeText={setTopic}
            placeholder="Topic to learn / goal"
            placeholderTextColor={COLORS.faint}
            style={styles.input}
          />

          <Text style={styles.fieldLabel}>Type</Text>
          <View style={styles.typeRow}>
            {TYPE_OPTIONS.map((opt) => (
              <Pressable
                key={opt.value}
                onPress={() => handleTypeChange(opt.value)}
                style={[styles.typeBtn, goalType === opt.value && styles.typeBtnActive]}
              >
                <Text style={[styles.typeBtnText, goalType === opt.value && styles.typeBtnTextActive]}>
                  {opt.icon} {opt.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.fieldLabel}>Due</Text>
          <View style={styles.modeRow}>
            <Pressable onPress={() => setDueMode("preset")} style={[styles.modeBtn, dueMode === "preset" && styles.modeBtnActive]}>
              <Text style={[styles.modeBtnText, dueMode === "preset" && styles.modeBtnTextActive]}>Quick preset</Text>
            </Pressable>
            <Pressable onPress={() => setDueMode("date")} style={[styles.modeBtn, dueMode === "date" && styles.modeBtnActive]}>
              <Text style={[styles.modeBtnText, dueMode === "date" && styles.modeBtnTextActive]}>By date</Text>
            </Pressable>
          </View>

          {dueMode === "preset" ? (
            <View style={styles.presetRow}>
              {PRESETS_BY_TYPE[goalType].map((n) => (
                <Pressable
                  key={n}
                  onPress={() => setPresetDays(n)}
                  style={[styles.presetPill, presetDays === n && styles.presetPillActive]}
                >
                  <Text style={[styles.presetPillText, presetDays === n && styles.presetPillTextActive]}>{n}d</Text>
                </Pressable>
              ))}
            </View>
          ) : (
            <View style={styles.dateFieldWrap}>
              <DateField value={customDate} onChange={setCustomDate} minimumDate={new Date(todayKey + "T00:00:00")} />
            </View>
          )}

          <Pressable onPress={addGoal} disabled={!canAdd} style={[styles.addBtn, !canAdd && styles.addBtnDisabled]}>
            <Text style={styles.addBtnText}>+ Add goal</Text>
          </Pressable>
        </View>

        {TYPE_OPTIONS.map((opt) => (
          <View key={opt.value} style={styles.section}>
            <Text style={styles.sectionTitle}>
              {opt.icon} {opt.label} Goals
            </Text>
            <View style={styles.list}>
              {grouped[opt.value].length === 0 && <Text style={styles.emptyText}>No {opt.label.toLowerCase()} goals yet.</Text>}
              {grouped[opt.value].map((g) => (
                <GoalRow key={g.id} goal={g} todayKey={todayKey} onToggle={() => toggleGoal(g.id)} onRemove={() => removeGoal(g.id)} />
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.bg },
  muted: { color: COLORS.muted },
  scroll: {
    backgroundColor: COLORS.bg,
    padding: 16,
    paddingBottom: 40,
    gap: 20,
  },
  header: {
    alignItems: "center",
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.text,
  },
  subtitle: {
    marginTop: 6,
    fontSize: 12,
    color: COLORS.muted,
    textAlign: "center",
  },
  formCard: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.cardAlt,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: COLORS.text,
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.muted,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  typeRow: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 12,
  },
  typeBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: "center",
  },
  typeBtnActive: {
    backgroundColor: COLORS.accentBg,
    borderColor: COLORS.accentBorder,
  },
  typeBtnText: {
    fontSize: 12,
    fontWeight: "500",
    color: COLORS.muted,
  },
  typeBtnTextActive: {
    color: COLORS.accent,
  },
  reminderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  reminderLabel: {
    fontSize: 13,
    fontWeight: "500",
    color: COLORS.text,
  },
  reminderHint: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: -8,
    paddingHorizontal: 2,
  },
  attentionCard: {
    borderWidth: 1,
    borderColor: "#f3cdc7",
    backgroundColor: "#fdeceb",
    borderRadius: 14,
    padding: 12,
  },
  attentionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#b3432f",
    marginBottom: 8,
  },
  modeRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
  },
  modeBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: "center",
  },
  modeBtnActive: {
    backgroundColor: COLORS.aiBg,
    borderColor: COLORS.aiBorder,
  },
  modeBtnText: {
    fontSize: 12,
    fontWeight: "500",
    color: COLORS.muted,
  },
  modeBtnTextActive: {
    color: COLORS.ai,
  },
  presetRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 12,
  },
  presetPill: {
    borderWidth: 1,
    borderColor: COLORS.aiBorder,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  presetPillActive: {
    backgroundColor: COLORS.ai,
    borderColor: COLORS.ai,
  },
  presetPillText: {
    fontSize: 12,
    fontWeight: "500",
    color: COLORS.ai,
  },
  presetPillTextActive: {
    color: "#ffffff",
  },
  dateFieldWrap: {
    marginBottom: 12,
  },
  addBtn: {
    backgroundColor: COLORS.ai,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  addBtnDisabled: {
    opacity: 0.5,
  },
  addBtnText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.text,
  },
  list: {
    gap: 8,
  },
  emptyText: {
    fontSize: 12.5,
    fontStyle: "italic",
    color: COLORS.faint,
  },
});