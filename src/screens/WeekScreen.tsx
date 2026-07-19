import React, { useCallback, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { Task } from "../core/types";
import { getTodayKey, getWeekDates, formatShortDate, getWeekdayLabel } from "../core/dateHelpers";
import { loadArchivedPlan, taskHasContent } from "../core/planLogic";
import { getStatus, CATEGORY_META, STATUS_META, COLORS } from "../core/constants";

/* ------------------------------------------------------------------ *
 *  Week View — Monday–Sunday for the week containing today. Reads
 *  from the ARCHIVE (loadArchivedPlan), not the live plan, so a day
 *  you've since cleared still shows what was actually done on it.
 *
 *  Collapsed (default): just the weekday/date, completed fraction,
 *  and progress bar — same as the original version.
 *  Tap a day to expand it and see that day's actual task list (text +
 *  status). Only one day is expanded at a time; tapping an expanded
 *  day again, or tapping a different day, collapses it.
 * ------------------------------------------------------------------ */

interface DaySummary {
  dateKey: string;
  tasks: Task[];
  completed: number;
}

export default function WeekScreen() {
  const todayKey = useMemo(() => getTodayKey(), []);
  const weekDates = useMemo(() => getWeekDates(todayKey), [todayKey]);

  const [days, setDays] = useState<DaySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedDate, setExpandedDate] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        const summaries = await Promise.all(
          weekDates.map(async (dateKey) => {
            const plan = await loadArchivedPlan(dateKey);
            const filled = plan.tasks.filter(taskHasContent);
            const completed = filled.filter((t) => getStatus(t.progress) === "completed").length;
            return { dateKey, tasks: filled, completed };
          })
        );
        if (!cancelled) {
          setDays(summaries);
          setLoading(false);
        }
      })();
      return () => {
        cancelled = true;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [todayKey])
  );

  const toggleDay = (dateKey: string) => {
    setExpandedDate((prev) => (prev === dateKey ? null : dateKey));
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Loading week…</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <View style={styles.header}>
        <Text style={styles.title}>Week View</Text>
        <Text style={styles.subtitle}>
          Week of {formatShortDate(weekDates[0])} – {formatShortDate(weekDates[6])}
        </Text>
      </View>

      <View style={styles.list}>
        {days.map((d) => {
          const isToday = d.dateKey === todayKey;
          const isExpanded = expandedDate === d.dateKey;
          const total = d.tasks.length;
          const pct = total > 0 ? Math.round((d.completed / total) * 100) : 0;

          return (
            <View key={d.dateKey} style={[styles.dayCard, isToday && styles.dayCardToday]}>
              <Pressable onPress={() => toggleDay(d.dateKey)} disabled={total === 0}>
                <View style={styles.dayHeader}>
                  <Text style={styles.dayLabel}>
                    {getWeekdayLabel(d.dateKey)} <Text style={styles.dayDate}>{formatShortDate(d.dateKey)}</Text>
                  </Text>
                  <View style={styles.dayHeaderRight}>
                    <Text style={styles.dayFraction}>{total === 0 ? "—" : `${d.completed}/${total}`}</Text>
                    {total > 0 && <Text style={styles.chevron}>{isExpanded ? "▾" : "▸"}</Text>}
                  </View>
                </View>

                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${pct}%` }]} />
                </View>
              </Pressable>

              {isExpanded && total > 0 && (
                <View style={styles.taskList}>
                  {d.tasks.map((t) => {
                    const meta = STATUS_META[getStatus(t.progress)];
                    return (
                      <View key={t.id} style={styles.taskRow}>
                        <View style={[styles.statusDot, { backgroundColor: meta.text }]} />
                        <Text style={styles.taskText} numberOfLines={1}>
                          {CATEGORY_META[t.category].icon} {t.text}
                        </Text>
                        <Text style={[styles.taskStatus, { color: meta.text }]}>{meta.label}</Text>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          );
        })}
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
  },
  list: {
    gap: 10,
  },
  dayCard: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 12,
  },
  dayCardToday: {
    borderColor: "#c98a63",
    backgroundColor: "#fff8f2",
  },
  dayHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  dayLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.text,
  },
  dayDate: {
    fontWeight: "400",
    color: COLORS.faint,
  },
  dayHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dayFraction: {
    fontSize: 12,
    color: COLORS.muted,
  },
  chevron: {
    fontSize: 12,
    color: COLORS.faint,
  },
  track: {
    height: 6,
    borderRadius: 999,
    backgroundColor: "#f3ece1",
    overflow: "hidden",
    marginBottom: 10,
  },
  fill: {
    height: "100%",
    backgroundColor: "#c98a63",
  },
  emptyText: {
    fontSize: 12,
    fontStyle: "italic",
    color: COLORS.faint,
  },
  taskList: {
    gap: 6,
  },
  taskRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  taskText: {
    flex: 1,
    fontSize: 12.5,
    color: COLORS.text,
  },
  taskStatus: {
    fontSize: 10,
    fontWeight: "600",
  },
});