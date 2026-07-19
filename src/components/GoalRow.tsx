import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Goal } from "../core/types";
import { daysBetween, formatShortDate } from "../core/dateHelpers";
import { COLORS } from "../core/constants";

const TYPE_META: Record<Goal["goalType"], { label: string; icon: string }> = {
  daily: { label: "Daily", icon: "☀️" },
  weekly: { label: "Weekly", icon: "📆" },
  monthly: { label: "Monthly", icon: "🗓️" },
};

interface Props {
  goal: Goal;
  todayKey: string;
  onToggle: () => void;
  onRemove: () => void;
  showTypeBadge?: boolean;
}

export function GoalRow({ goal, todayKey, onToggle, onRemove, showTypeBadge = false }: Props) {
  const left = daysBetween(todayKey, goal.dueDate);
  const overdue = !goal.completed && left < 0;
  const urgent = !goal.completed && left >= 0 && left <= 2;

  const badge = goal.completed
    ? { text: "#3f7a56", bg: "#eef6f0", border: "#cfe6d6" }
    : overdue
    ? { text: "#b3432f", bg: "#fdeceb", border: "#f3cdc7" }
    : urgent
    ? { text: "#a15c2e", bg: "#fff3e9", border: "#f0dcc4" }
    : { text: "#4f6f8f", bg: "#e9f0f6", border: "#cddcea" };

  const label = goal.completed ? "Done" : overdue ? `${Math.abs(left)}d overdue` : left === 0 ? "Due today" : `${left}d left`;

  return (
    <View style={styles.row}>
      <Pressable onPress={onToggle} style={[styles.checkbox, goal.completed && styles.checkboxDone]} hitSlop={6}>
        {goal.completed && <Text style={styles.checkMark}>✓</Text>}
      </Pressable>

      <View style={styles.middle}>
        <Text style={[styles.topic, goal.completed && styles.topicDone]}>{goal.topic}</Text>
        <View style={styles.badgeRow}>
          <View style={[styles.badge, { backgroundColor: badge.bg, borderColor: badge.border }]}>
            <Text style={[styles.badgeText, { color: badge.text }]}>{label}</Text>
          </View>
          <Text style={styles.dueDateText}>Due {formatShortDate(goal.dueDate)}</Text>
          {showTypeBadge && (
            <View style={styles.typeBadge}>
              <Text style={styles.typeBadgeText}>
                {(TYPE_META[goal.goalType] || TYPE_META.daily).icon} {(TYPE_META[goal.goalType] || TYPE_META.daily).label}
              </Text>
            </View>
          )}
        </View>
      </View>

      <Pressable onPress={onRemove} hitSlop={8} style={styles.removeBtn}>
        <Text style={styles.removeText}>×</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 12,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#d8c9ae",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  checkboxDone: {
    backgroundColor: "#3f7a56",
    borderColor: "#3f7a56",
  },
  checkMark: {
    fontSize: 11,
    color: "#ffffff",
    fontWeight: "700",
  },
  middle: {
    flex: 1,
  },
  topic: {
    fontSize: 14,
    color: COLORS.text,
  },
  topicDone: {
    textDecorationLine: "line-through",
    color: COLORS.faint,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 6,
  },
  badge: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "500",
  },
  dueDateText: {
    fontSize: 11,
    color: COLORS.faint,
  },
  typeBadge: {
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: "#f3ece1",
  },
  typeBadgeText: {
    fontSize: 11,
    color: "#8a7f70",
  },
  removeBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  removeText: {
    fontSize: 18,
    color: COLORS.faint,
  },
});