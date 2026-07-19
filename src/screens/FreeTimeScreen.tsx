import React, { useCallback, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { getTodayKey, getWeekDates, formatShortDate, getWeekdayLabel, getWeekdayKey } from "../core/dateHelpers";
import { loadArchivedPlan } from "../core/planLogic";
import { loadWeeklySchedule, getBlocksForDay } from "../core/weeklySchedule";
import { combineDayBusyBlocks, computeFreeGaps, totalFreeMinutes, BusyBlock, FreeGap } from "../core/freeTime";
import { COLORS } from "../core/constants";

/* ------------------------------------------------------------------ *
 *  Free Time — "when am I actually free this week?"
 *
 *  For each day: PERMANENT weekly blocks (classes, etc.) + that day's
 *  own Day Schedule blocks are combined into one busy timeline, and
 *  the gaps between them become your free time. Each day renders as
 *  a 24-hour bar (busy = terracotta / brown, free = the light green
 *  background showing through), with a tap-to-expand itemized
 *  breakdown below.
 *
 *  Reads day-specific blocks from the ARCHIVE (same convention as
 *  Week View), so it reflects whatever's actually been saved.
 * ------------------------------------------------------------------ */

const HOUR_MARKS = [0, 6, 12, 18, 24];

interface DayFreeSummary {
  dateKey: string;
  busy: BusyBlock[];
  gaps: FreeGap[];
  freeMinutes: number;
}

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function timeStrToMin(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export default function FreeTimeScreen() {
  const todayKey = useMemo(() => getTodayKey(), []);
  const weekDates = useMemo(() => getWeekDates(todayKey), [todayKey]);

  const [days, setDays] = useState<DayFreeSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedDate, setExpandedDate] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        const weeklyBlocks = await loadWeeklySchedule();
        const summaries = await Promise.all(
          weekDates.map(async (dateKey) => {
            const plan = await loadArchivedPlan(dateKey);
            const permanent = getBlocksForDay(weeklyBlocks, getWeekdayKey(dateKey));
            const busy = combineDayBusyBlocks(permanent, plan.schedule);
            const gaps = computeFreeGaps(busy);
            return { dateKey, busy, gaps, freeMinutes: totalFreeMinutes(gaps) };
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

  const toggleDay = (dateKey: string) => setExpandedDate((prev) => (prev === dateKey ? null : dateKey));

  if (loading) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Loading free time…</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <View style={styles.header}>
        <Text style={styles.title}>Free Time</Text>
        <Text style={styles.subtitle}>
          Week of {formatShortDate(weekDates[0])} – {formatShortDate(weekDates[6])}
        </Text>
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: COLORS.accent }]} />
            <Text style={styles.legendText}>Busy</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: "#cfe6d6" }]} />
            <Text style={styles.legendText}>Free</Text>
          </View>
        </View>
      </View>

      <View style={styles.list}>
        {days.map((d) => {
          const isToday = d.dateKey === todayKey;
          const isExpanded = expandedDate === d.dateKey;

          return (
            <View key={d.dateKey} style={[styles.dayCard, isToday && styles.dayCardToday]}>
              <Pressable onPress={() => toggleDay(d.dateKey)}>
                <View style={styles.dayHeader}>
                  <Text style={styles.dayLabel}>
                    {getWeekdayLabel(d.dateKey)} <Text style={styles.dayDate}>{formatShortDate(d.dateKey)}</Text>
                  </Text>
                  <View style={styles.dayHeaderRight}>
                    <Text style={styles.freeText}>{formatDuration(d.freeMinutes)} free</Text>
                    <Text style={styles.chevron}>{isExpanded ? "▾" : "▸"}</Text>
                  </View>
                </View>

                <View style={styles.bar}>
                  {d.busy.map((b, i) => {
                    const startMin = timeStrToMin(b.start);
                    const endMin = timeStrToMin(b.end);
                    const left = (startMin / 1440) * 100;
                    const width = Math.max(((endMin - startMin) / 1440) * 100, 0.6);
                    return (
                      <View
                        key={i}
                        style={[
                          styles.barSegment,
                          { left: `${left}%`, width: `${width}%`, backgroundColor: b.source === "permanent" ? "#8a5a3a" : COLORS.accent },
                        ]}
                      />
                    );
                  })}
                </View>

                <View style={styles.hourRow}>
                  {HOUR_MARKS.map((h) => (
                    <Text key={h} style={styles.hourMark}>
                      {String(h).padStart(2, "0")}
                    </Text>
                  ))}
                </View>
              </Pressable>

              {isExpanded && (
                <View style={styles.detail}>
                  {d.busy.length > 0 && (
                    <View style={styles.detailGroup}>
                      <Text style={styles.detailGroupTitle}>Busy</Text>
                      {d.busy.map((b, i) => (
                        <View key={i} style={styles.detailRow}>
                          <View style={[styles.detailDot, { backgroundColor: b.source === "permanent" ? "#8a5a3a" : COLORS.accent }]} />
                          <Text style={styles.detailText}>
                            {b.start}–{b.end} · {b.label || "(untitled)"} {b.source === "permanent" ? "· fixed" : ""}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                  <View style={styles.detailGroup}>
                    <Text style={[styles.detailGroupTitle, { color: "#3f7a56" }]}>Free</Text>
                    {d.gaps.length === 0 ? (
                      <Text style={styles.detailEmpty}>No free time left today.</Text>
                    ) : (
                      d.gaps.map((g, i) => (
                        <View key={i} style={styles.detailRow}>
                          <View style={[styles.detailDot, { backgroundColor: "#cfe6d6" }]} />
                          <Text style={styles.detailText}>
                            {g.start}–{g.end}
                          </Text>
                        </View>
                      ))
                    )}
                  </View>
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
  legend: {
    flexDirection: "row",
    gap: 14,
    marginTop: 10,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11,
    color: COLORS.muted,
  },
  list: {
    gap: 12,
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
  freeText: {
    fontSize: 11.5,
    color: "#3f7a56",
    fontWeight: "600",
  },
  chevron: {
    fontSize: 12,
    color: COLORS.faint,
  },
  bar: {
    height: 22,
    borderRadius: 6,
    backgroundColor: "#eef6f0",
    overflow: "hidden",
    position: "relative",
  },
  barSegment: {
    position: "absolute",
    top: 0,
    bottom: 0,
    borderRadius: 3,
  },
  hourRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 3,
  },
  hourMark: {
    fontSize: 9,
    color: COLORS.faint,
  },
  detail: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 10,
  },
  detailGroup: {
    gap: 4,
  },
  detailGroupTitle: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    color: COLORS.accent,
    marginBottom: 2,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  detailDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  detailText: {
    fontSize: 12.5,
    color: COLORS.text,
  },
  detailEmpty: {
    fontSize: 12,
    fontStyle: "italic",
    color: COLORS.faint,
  },
});