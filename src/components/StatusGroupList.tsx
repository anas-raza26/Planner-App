import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { Task, TaskStatus } from "../core/types";
import { CATEGORY_META, STATUS_META, STATUS_ORDER, getStatus } from "../core/constants";

interface Props {
  tasks: Task[];
}

/** Groups tasks by their derived status (Completed / Half-finished /
 *  Started / Remaining) and renders each non-empty group as a colored
 *  card — same visual grouping as the web app's Evening Review. */
export function StatusGroupList({ tasks }: Props) {
  const grouped: Record<TaskStatus, Task[]> = { remaining: [], started: [], half: [], completed: [] };
  tasks.forEach((t) => grouped[getStatus(t.progress)].push(t));

  const order = [...STATUS_ORDER].reverse(); // completed first, remaining last

  return (
    <View style={styles.container}>
      {order.map((status) => {
        const items = grouped[status];
        if (items.length === 0) return null;
        const meta = STATUS_META[status];
        return (
          <View key={status} style={[styles.group, { backgroundColor: meta.bg, borderColor: meta.border }]}>
            <Text style={[styles.groupTitle, { color: meta.text }]}>
              {meta.label} ({items.length})
            </Text>
            {items.map((t) => (
              <Text key={t.id} style={styles.item}>
                {CATEGORY_META[t.category].icon} {t.text}
              </Text>
            ))}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  group: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
  },
  groupTitle: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  item: {
    fontSize: 13,
    color: "#2b2620",
    marginTop: 2,
  },
});