import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { DailyPlan, StreakData, Task } from "../core/types";
import { getTodayKey, formatFriendlyDate, getQuoteOfTheDay } from "../core/dateHelpers";
import { emptyPlan, emptyTask, loadPlan, planHasContent, saveAndArchive, savePlan, taskHasContent } from "../core/planLogic";
import { bumpStreak, loadStreak } from "../core/streak";
import { migrateBacklogIfNeeded } from "../core/backlog";
import { COLORS } from "../core/constants";
import { Card } from "../components/Card";
import { TaskRow } from "../components/TaskRow";
import { MiddayTaskRow } from "../components/MiddayTaskRow";
import { StatusGroupList } from "../components/StatusGroupList";

/* ------------------------------------------------------------------ *
 *  STEP 3 — Midday Check + Evening Review added, reusing the SAME
 *  `plan` state as Morning. This mirrors the web app exactly: all
 *  three sections read/write one DailyPlan, they just show/allow
 *  different things:
 *    - Morning: add, edit text, set category, slide progress
 *    - Midday:  slide progress only (read-only text)
 *    - Evening: fully read-only + two reflection fields
 *
 *  Streak and auto-backlog are also wired in now.
 *
 *  Load-on-focus (not just mount): the Schedule tab writes to this
 *  same DailyPlan (plan.schedule), and tab screens stay mounted in
 *  the background in React Navigation. Without reloading on focus,
 *  coming back to Today after editing Schedule could show stale data
 *  and then autosave overwrite Schedule's changes. `hasLoadedRef`
 *  keeps this silent after the first load, so switching tabs doesn't
 *  flash a loading spinner every time — it just quietly refreshes.
 *  (Trade-off: if you switch tabs within ~600ms of typing, before the
 *  autosave debounce fires, that last keystroke can be lost. Fine for
 *  a first version; a "save on blur" could tighten this later.)
 * ------------------------------------------------------------------ */

export default function TodayScreen() {
  const todayKey = useMemo(() => getTodayKey(), []);
  const friendlyDate = useMemo(() => formatFriendlyDate(todayKey), [todayKey]);
  const quote = useMemo(() => getQuoteOfTheDay(), []);

  const [plan, setPlan] = useState<DailyPlan>(() => emptyPlan(todayKey));
  const [streak, setStreak] = useState<StreakData>({ count: 0, lastSavedDate: "" });
  const [carriedCount, setCarriedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [savedPulse, setSavedPulse] = useState(false);
  const hasLoadedRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        // Backlog only ever needs to run once (it's guarded internally),
        // but calling it again here is harmless and cheap.
        const carried = await migrateBacklogIfNeeded(todayKey);
        if (cancelled) return;
        setCarriedCount(carried);

        const loaded = await loadPlan(todayKey);
        if (cancelled) return;
        setPlan(loaded);

        const streakData = await loadStreak();
        if (cancelled) return;
        setStreak(streakData);

        if (!hasLoadedRef.current) {
          hasLoadedRef.current = true;
          setLoading(false);
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [todayKey])
  );

  // Autosave shortly after any edit. Uses saveAndArchive so Monthly
  // Review / Week View / the quiz topic list all see this progress —
  // even if today gets cleared later.
  useEffect(() => {
    if (loading) return;
    const timeout = setTimeout(async () => {
      if (planHasContent(plan)) {
        await saveAndArchive(plan);
        const nextStreak = await bumpStreak(todayKey);
        setStreak(nextStreak);
        setSavedPulse(true);
        setTimeout(() => setSavedPulse(false), 1200);
      }
    }, 600);
    return () => clearTimeout(timeout);
  }, [plan, loading, todayKey]);

  const updateTask = (id: string, next: Task) => setPlan((prev) => ({ ...prev, tasks: prev.tasks.map((t) => (t.id === id ? next : t)) }));
  const removeTask = (id: string) => setPlan((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
  const addTask = () => setPlan((prev) => ({ ...prev, tasks: [...prev.tasks, emptyTask()] }));

  const handleSaveNow = async () => {
    await saveAndArchive(plan);
    const nextStreak = await bumpStreak(todayKey);
    setStreak(nextStreak);
    setSavedPulse(true);
    setTimeout(() => setSavedPulse(false), 1200);
  };

  const handleClearToday = () => {
    Alert.alert(
      "Clear today?",
      "This resets today's working view — your task list, learn/improve, and reflection start blank again. Anything already saved still counts in Monthly Review, Week View, and the quiz topic list.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear",
          style: "destructive",
          onPress: async () => {
            const cleared = emptyPlan(todayKey);
            // Plain savePlan on purpose — NOT saveAndArchive. This resets
            // the live/editable plan without touching the archive, so
            // whatever was already saved today stays in your history.
            await savePlan(cleared);
            setPlan(cleared);
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Loading today's plan…</Text>
      </View>
    );
  }

  const filledTasks = plan.tasks.filter(taskHasContent);

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.eyebrow}>Today: {friendlyDate}</Text>
          <Text style={styles.title}>One-Page Daily Planner</Text>

          <View style={styles.badgeRow}>
            {streak.count > 0 && (
              <View style={styles.streakBadge}>
                <Text style={styles.streakText}>
                  🔥 {streak.count} day{streak.count === 1 ? "" : "s"} in a row
                </Text>
              </View>
            )}
            {savedPulse && (
              <View style={styles.savedBadge}>
                <Text style={styles.savedText}>✓ Saved</Text>
              </View>
            )}
          </View>

          {carriedCount > 0 && (
            <View style={styles.carriedBanner}>
              <Text style={styles.carriedBannerText}>
                ⏪ {carriedCount} unfinished task{carriedCount === 1 ? "" : "s"} carried over from yesterday
              </Text>
            </View>
          )}

          <Text style={styles.quote}>"{quote}"</Text>
        </View>

        {/* Morning */}
        <Card icon="☀️" title="07:00 – Morning Plan" subtitle="Add today's tasks — this is the only place new tasks go in.">
          <TextInput
            value={plan.learn}
            onChangeText={(learn) => setPlan((prev) => ({ ...prev, learn }))}
            placeholder="One thing to learn today"
            placeholderTextColor={COLORS.faint}
            style={styles.textField}
          />
          <TextInput
            value={plan.improve}
            onChangeText={(improve) => setPlan((prev) => ({ ...prev, improve }))}
            placeholder="One thing to improve today"
            placeholderTextColor={COLORS.faint}
            style={styles.textField}
          />

          <View style={styles.taskList}>
            {plan.tasks.length === 0 && <Text style={styles.emptyText}>No tasks yet — add your first one below.</Text>}
            {plan.tasks.map((t) => (
              <TaskRow key={t.id} task={t} onChange={(next) => updateTask(t.id, next)} onRemove={() => removeTask(t.id)} />
            ))}
          </View>

          <Pressable style={styles.addButton} onPress={addTask}>
            <Text style={styles.addButtonText}>+ Add task</Text>
          </Pressable>
        </Card>

        {/* Midday */}
        <Card icon="🌤️" title="12:00 – Midday Check" subtitle="Slide to update progress. No new tasks here.">
          <View style={styles.taskList}>
            {filledTasks.length === 0 && <Text style={styles.emptyText}>Nothing planned yet — add tasks in Morning Plan first.</Text>}
            {filledTasks.map((t) => (
              <MiddayTaskRow key={t.id} task={t} onChange={(next) => updateTask(t.id, next)} />
            ))}
          </View>
        </Card>

        {/* Evening */}
        <Card icon="🌙" title="20:00 – Evening Review" subtitle="A read-only look back at today.">
          {filledTasks.length === 0 ? (
            <Text style={styles.emptyText}>No tasks were logged today.</Text>
          ) : (
            <View style={styles.eveningGroups}>
              <StatusGroupList tasks={filledTasks} />
            </View>
          )}

          <TextInput
            value={plan.wentWell}
            onChangeText={(wentWell) => setPlan((prev) => ({ ...prev, wentWell }))}
            placeholder="What went well today?"
            placeholderTextColor={COLORS.faint}
            multiline
            style={[styles.textField, styles.textArea]}
          />
          <TextInput
            value={plan.couldBeBetter}
            onChangeText={(couldBeBetter) => setPlan((prev) => ({ ...prev, couldBeBetter }))}
            placeholder="What could be better?"
            placeholderTextColor={COLORS.faint}
            multiline
            style={[styles.textField, styles.textArea]}
          />
        </Card>

        {/* Save / Clear */}
        <View style={styles.actionsRow}>
          <Pressable style={styles.saveButton} onPress={handleSaveNow}>
            <Text style={styles.saveButtonText}>Save</Text>
          </Pressable>
          <Pressable style={styles.clearButton} onPress={handleClearToday}>
            <Text style={styles.clearButtonText}>Clear today</Text>
          </Pressable>
        </View>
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
    gap: 16,
  },
  header: {
    alignItems: "center",
    marginBottom: 4,
  },
  eyebrow: {
    fontSize: 11,
    letterSpacing: 1.5,
    textTransform: "uppercase",
    color: COLORS.muted,
    marginBottom: 6,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: COLORS.text,
    textAlign: "center",
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
    marginTop: 10,
  },
  streakBadge: {
    backgroundColor: COLORS.accentBg,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  streakText: {
    fontSize: 11,
    color: COLORS.accent,
    fontWeight: "600",
  },
  savedBadge: {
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
  carriedBanner: {
    marginTop: 10,
    backgroundColor: COLORS.accentBg,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  carriedBannerText: {
    fontSize: 11,
    color: COLORS.accent,
  },
  quote: {
    marginTop: 10,
    fontSize: 13,
    fontStyle: "italic",
    color: COLORS.muted,
    textAlign: "center",
  },
  textField: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.cardAlt,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: COLORS.text,
    marginBottom: 8,
  },
  textArea: {
    minHeight: 60,
    textAlignVertical: "top",
  },
  taskList: {
    gap: 10,
    marginTop: 4,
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
  eveningGroups: {
    marginBottom: 12,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 12,
  },
  saveButton: {
    flex: 1,
    backgroundColor: COLORS.text,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  saveButtonText: {
    color: "#fdf6ee",
    fontSize: 15,
    fontWeight: "600",
  },
  clearButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#e2b8a0",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  clearButtonText: {
    color: COLORS.accent,
    fontSize: 15,
    fontWeight: "600",
  },
});