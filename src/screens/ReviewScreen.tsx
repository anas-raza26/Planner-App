import React, { useCallback, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { Goal, QuizQuestion } from "../core/types";
import { getCurrentMonthPrefix, formatMonthLabel, formatShortDate, getTodayKey } from "../core/dateHelpers";
import { getMonthlyStats, MonthlyStats } from "../core/monthlyStats";
import { generateQuizPaper, getAllStudyTopics } from "../core/quiz";
import { getGoalsDueInMonth, loadGoals, saveGoals } from "../core/goals";
import { CATEGORY_META, CATEGORY_ORDER, STATUS_META, COLORS } from "../core/constants";
import { GoalRow } from "../components/GoalRow";

export default function ReviewScreen() {
  const todayKey = useMemo(() => getTodayKey(), []);
  const monthPrefix = useMemo(() => getCurrentMonthPrefix(), []);
  const monthLabel = useMemo(() => formatMonthLabel(monthPrefix), [monthPrefix]);

  const [stats, setStats] = useState<MonthlyStats | null>(null);
  const [monthGoals, setMonthGoals] = useState<Goal[]>([]);
  const [goalFilter, setGoalFilter] = useState<"all" | "completed" | "remaining">("all");
  const [topics, setTopics] = useState<string[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [quiz, setQuiz] = useState<QuizQuestion[] | null>(null);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);

  // Reload whenever this tab is focused — reflects anything just saved
  // on Today/Schedule/Goals without needing a manual refresh. Tasks and
  // topics come from the ARCHIVE, so a cleared day still counts here.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        const [monthlyStats, studyTopics, goalsThisMonth] = await Promise.all([
          getMonthlyStats(monthPrefix),
          getAllStudyTopics(),
          getGoalsDueInMonth(monthPrefix),
        ]);
        if (!cancelled) {
          setStats(monthlyStats);
          setTopics(studyTopics);
          setMonthGoals(goalsThisMonth);
          setLoading(false);
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [monthPrefix])
  );

  const toggleTopic = (topic: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(topic)) next.delete(topic);
      else next.add(topic);
      return next;
    });
  };

  const handleGenerate = () => {
    if (selected.size === 0) return;
    setGenerating(true);
    setTimeout(() => {
      setQuiz(generateQuizPaper(Array.from(selected)));
      setGenerating(false);
    }, 500);
  };

  // Goals can be checked off / removed right from the review too — this
  // reuses the same goals.ts storage the Goals tab writes to.
  const toggleGoal = async (id: string) => {
    const all = await loadGoals();
    const next = all.map((g) => (g.id === id ? { ...g, completed: !g.completed } : g));
    await saveGoals(next);
    setMonthGoals(next.filter((g) => g.dueDate.startsWith(monthPrefix)));
  };
  const removeGoal = async (id: string) => {
    const all = await loadGoals();
    const next = all.filter((g) => g.id !== id);
    await saveGoals(next);
    setMonthGoals(next.filter((g) => g.dueDate.startsWith(monthPrefix)));
  };

  if (loading || !stats) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Loading review…</Text>
      </View>
    );
  }

  const totalCompleted = stats.completed.length;
  const totalRemaining = stats.remaining.length;
  const total = totalCompleted + totalRemaining;
  const rate = total > 0 ? Math.round((totalCompleted / total) * 100) : 0;

  const goalsCompleted = monthGoals.filter((g) => g.completed).length;
  const goalsRemaining = monthGoals.length - goalsCompleted;
  const goalsRate = monthGoals.length > 0 ? Math.round((goalsCompleted / monthGoals.length) * 100) : 0;

  const filteredMonthGoals =
    goalFilter === "completed"
      ? monthGoals.filter((g) => g.completed)
      : goalFilter === "remaining"
      ? monthGoals.filter((g) => !g.completed)
      : monthGoals;

  // Combined view across tasks AND goals, so the headline percentage
  // reflects everything you're tracking this month, not just tasks.
  const overallCompleted = totalCompleted + goalsCompleted;
  const overallTotal = total + monthGoals.length;
  const overallRate = overallTotal > 0 ? Math.round((overallCompleted / overallTotal) * 100) : 0;

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      {/* Monthly Review */}
      <View style={styles.header}>
        <Text style={styles.title}>Monthly Review</Text>
        <Text style={styles.subtitle}>{monthLabel} — what's done, and what's still open.</Text>
        {overallTotal > 0 && (
          <Text style={styles.overallText}>
            Overall: {overallRate}% complete across tasks and goals ({overallCompleted}/{overallTotal})
          </Text>
        )}
      </View>

      <View style={styles.statsRow}>
        <View style={[styles.statCard, styles.statCompleted]}>
          <Text style={[styles.statNumber, { color: "#3f7a56" }]}>{totalCompleted}</Text>
          <Text style={[styles.statLabel, { color: "#5c8a6c" }]}>Completed</Text>
        </View>
        <View style={[styles.statCard, styles.statRemaining]}>
          <Text style={[styles.statNumber, { color: "#a15c2e" }]}>{totalRemaining}</Text>
          <Text style={[styles.statLabel, { color: "#b8763f" }]}>Remaining</Text>
        </View>
        <View style={[styles.statCard, styles.statRate]}>
          <Text style={[styles.statNumber, { color: "#4f6f8f" }]}>{rate}%</Text>
          <Text style={[styles.statLabel, { color: "#6c8aa6" }]}>Done rate</Text>
        </View>
      </View>

      <View style={styles.categoryList}>
        {CATEGORY_ORDER.map((c) => {
          const s = stats.byCategory[c];
          const catTotal = s.completed + s.remaining;
          if (catTotal === 0) return null;
          return (
            <View key={c} style={styles.categoryRow}>
              <Text style={styles.categoryLabel}>
                {CATEGORY_META[c].icon} {CATEGORY_META[c].label}
              </Text>
              <Text style={styles.categoryCounts}>
                {s.completed} completed · {s.remaining} remaining
              </Text>
            </View>
          );
        })}
        {total === 0 && <Text style={styles.emptyText}>No tasks logged yet this month.</Text>}
      </View>

      {total > 0 && (
        <View style={styles.listsRow}>
          <View style={styles.listCol}>
            <Text style={[styles.listTitle, { color: "#3f7a56" }]}>Completed</Text>
            {stats.completed.length === 0 && <Text style={styles.emptyText}>None yet</Text>}
            {stats.completed.map((e, i) => (
              <Text key={i} style={styles.listItem}>
                ✓ {CATEGORY_META[e.category].icon} {e.text} <Text style={styles.listDate}>({formatShortDate(e.date)})</Text>
              </Text>
            ))}
          </View>
          <View style={styles.listCol}>
            <Text style={[styles.listTitle, { color: "#a15c2e" }]}>Remaining</Text>
            {stats.remaining.length === 0 && <Text style={styles.emptyText}>Nothing left — nice!</Text>}
            {stats.remaining.map((e, i) => (
              <Text key={i} style={styles.listItem}>
                • {CATEGORY_META[e.category].icon} {e.text}{" "}
                <Text style={styles.listDate}>
                  ({STATUS_META[e.status].label}, {formatShortDate(e.date)})
                </Text>
              </Text>
            ))}
          </View>
        </View>
      )}

      {/* Goals due this month */}
      <View style={styles.goalsSection}>
        <Text style={styles.goalsSectionTitle}>🎯 Goals This Month</Text>
        {monthGoals.length === 0 ? (
          <Text style={styles.goalsSectionSubtitle}>No goals due this month.</Text>
        ) : (
          <>
            <View style={styles.goalsStatsRow}>
              <Pressable
                onPress={() => setGoalFilter((f) => (f === "completed" ? "all" : "completed"))}
                style={[styles.goalsStatCard, styles.statCompleted, goalFilter === "completed" && styles.goalsStatCardActive]}
              >
                <Text style={[styles.goalsStatNumber, { color: "#3f7a56" }]}>{goalsCompleted}</Text>
                <Text style={[styles.goalsStatLabel, { color: "#5c8a6c" }]}>Completed</Text>
              </Pressable>
              <Pressable
                onPress={() => setGoalFilter((f) => (f === "remaining" ? "all" : "remaining"))}
                style={[styles.goalsStatCard, styles.statRemaining, goalFilter === "remaining" && styles.goalsStatCardActive]}
              >
                <Text style={[styles.goalsStatNumber, { color: "#a15c2e" }]}>{goalsRemaining}</Text>
                <Text style={[styles.goalsStatLabel, { color: "#b8763f" }]}>Remaining</Text>
              </Pressable>
              <View style={[styles.goalsStatCard, styles.statRate]}>
                <Text style={[styles.goalsStatNumber, { color: "#4f6f8f" }]}>{goalsRate}%</Text>
                <Text style={[styles.goalsStatLabel, { color: "#6c8aa6" }]}>Done rate</Text>
              </View>
            </View>
            <Text style={styles.goalsFilterHint}>
              {goalFilter === "all"
                ? "Showing all goals due this month — tap Completed or Remaining above to filter."
                : `Showing only ${goalFilter} goals — tap again to show all.`}
            </Text>
          </>
        )}
        <View style={styles.list}>
          {filteredMonthGoals.length === 0 && monthGoals.length > 0 && (
            <Text style={styles.emptyText}>No {goalFilter} goals due this month.</Text>
          )}
          {filteredMonthGoals.map((g) => (
            <GoalRow
              key={g.id}
              goal={g}
              todayKey={todayKey}
              onToggle={() => toggleGoal(g.id)}
              onRemove={() => removeGoal(g.id)}
              showTypeBadge
            />
          ))}
        </View>
      </View>

      {/* AI Quiz */}
      <View style={styles.quizSection}>
        <Text style={styles.quizTitle}>📝 AI: Quiz Paper from Study Topics</Text>
        <Text style={styles.quizSubtitle}>Pick topics you've tagged as Study, and generate a short practice paper.</Text>

        {topics.length === 0 ? (
          <Text style={styles.emptyText}>No Study-tagged tasks yet. Tag a task "Study" in Morning Plan to see topics here.</Text>
        ) : (
          <>
            <View style={styles.topicRow}>
              {topics.map((topic) => {
                const active = selected.has(topic);
                return (
                  <Pressable
                    key={topic}
                    onPress={() => toggleTopic(topic)}
                    style={[styles.topicPill, active && styles.topicPillActive]}
                  >
                    <Text style={[styles.topicPillText, active && styles.topicPillTextActive]}>📚 {topic}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              onPress={handleGenerate}
              disabled={selected.size === 0 || generating}
              style={[styles.generateBtn, (selected.size === 0 || generating) && styles.generateBtnDisabled]}
            >
              <Text style={styles.generateBtnText}>{generating ? "Generating…" : "Generate quiz paper"}</Text>
            </Pressable>
          </>
        )}

        {quiz && (
          <View style={styles.paperCard}>
            <Text style={styles.paperTitle}>Practice Paper</Text>
            {quiz.map((q, i) => (
              <Text key={q.id} style={styles.paperItem}>
                {i + 1}. <Text style={styles.paperTopic}>[{q.topic}]</Text> {q.question}
              </Text>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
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
    marginBottom: 16,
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
  overallText: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.accent,
    textAlign: "center",
  },
  statsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    alignItems: "center",
  },
  statCompleted: { backgroundColor: "#eef6f0", borderColor: "#cfe6d6" },
  statRemaining: { backgroundColor: "#fff3e9", borderColor: "#f0dcc4" },
  statRate: { backgroundColor: "#eef3f7", borderColor: "#cddcea" },
  statNumber: {
    fontSize: 22,
    fontWeight: "700",
  },
  statLabel: {
    fontSize: 11,
    marginTop: 2,
  },
  categoryList: {
    gap: 6,
    marginBottom: 16,
  },
  categoryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  categoryLabel: {
    fontSize: 13,
    color: "#5c5346",
  },
  categoryCounts: {
    fontSize: 12,
    color: COLORS.muted,
  },
  listsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 24,
  },
  listCol: {
    flex: 1,
  },
  listTitle: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  listItem: {
    fontSize: 12.5,
    color: COLORS.text,
    marginBottom: 6,
  },
  listDate: {
    color: COLORS.faint,
  },
  emptyText: {
    fontSize: 12.5,
    fontStyle: "italic",
    color: COLORS.faint,
  },
  goalsSection: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
    marginBottom: 20,
  },
  goalsSectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.text,
    marginBottom: 2,
  },
  goalsSectionSubtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginBottom: 10,
  },
  goalsStatsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  goalsStatCard: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    padding: 8,
    alignItems: "center",
  },
  goalsStatCardActive: {
    borderWidth: 2,
    borderColor: COLORS.text,
  },
  goalsFilterHint: {
    fontSize: 10.5,
    fontStyle: "italic",
    color: COLORS.muted,
    marginBottom: 10,
  },
  goalsStatNumber: {
    fontSize: 18,
    fontWeight: "700",
  },
  goalsStatLabel: {
    fontSize: 10,
    marginTop: 1,
  },
  list: {
    gap: 8,
  },
  quizSection: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: "rgba(255,255,255,0.6)",
    borderRadius: 16,
    padding: 14,
  },
  quizTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.text,
    marginBottom: 4,
  },
  quizSubtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginBottom: 12,
  },
  topicRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 12,
  },
  topicPill: {
    borderWidth: 1,
    borderColor: COLORS.aiBorder,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  topicPillActive: {
    backgroundColor: COLORS.ai,
    borderColor: COLORS.ai,
  },
  topicPillText: {
    fontSize: 12,
    color: COLORS.ai,
    fontWeight: "500",
  },
  topicPillTextActive: {
    color: "#ffffff",
  },
  generateBtn: {
    backgroundColor: COLORS.ai,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  generateBtnDisabled: {
    opacity: 0.5,
  },
  generateBtnText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
  },
  paperCard: {
    marginTop: 14,
    backgroundColor: COLORS.aiBg,
    borderWidth: 1,
    borderColor: COLORS.aiBorder,
    borderRadius: 14,
    padding: 14,
  },
  paperTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#4a3f82",
    marginBottom: 8,
  },
  paperItem: {
    fontSize: 13,
    color: "#3f3660",
    marginBottom: 8,
    lineHeight: 18,
  },
  paperTopic: {
    color: "#8a7f70",
    fontStyle: "italic",
  },
});