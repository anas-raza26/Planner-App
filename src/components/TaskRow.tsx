import React, { useRef } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import ReanimatedSwipeable, { SwipeableMethods } from "react-native-gesture-handler/ReanimatedSwipeable";

import { Task } from "../core/types";
import { CATEGORY_META, CATEGORY_ORDER, COLORS } from "../core/constants";
import { formatShortDate } from "../core/dateHelpers";
import { SegmentedControl } from "./SegmentedControl";
import { ProgressSlider } from "./ProgressSlider";

interface Props {
  task: Task;
  onChange: (next: Task) => void;
  onRemove: () => void;
}

/* ------------------------------------------------------------------ *
 *  Swipe right  -> reveals a green "Complete" action (sets progress
 *                  to 100%, then closes itself back up — the row
 *                  stays, just marked done).
 *  Swipe left   -> reveals a red "Delete" action (removes the task;
 *                  no need to close, the row unmounts).
 *
 *  Faster than dragging the slider all the way to 100% or hunting for
 *  the small × button, for the two most common actions on a task.
 * ------------------------------------------------------------------ */

function CompleteAction() {
  return (
    <View style={styles.completeAction}>
      <Text style={styles.actionText}>✓ Complete</Text>
    </View>
  );
}

function DeleteAction() {
  return (
    <View style={styles.deleteAction}>
      <Text style={styles.actionText}>🗑 Delete</Text>
    </View>
  );
}

export function TaskRow({ task, onChange, onRemove }: Props) {
  const swipeableRef = useRef<SwipeableMethods>(null);

  const handleSwipeableOpen = (direction: "left" | "right") => {
    if (direction === "left") {
      onChange({ ...task, progress: 100 });
      swipeableRef.current?.close();
    } else {
      onRemove();
    }
  };

  return (
    <ReanimatedSwipeable
      ref={swipeableRef}
      renderLeftActions={CompleteAction}
      renderRightActions={DeleteAction}
      leftThreshold={70}
      rightThreshold={70}
      overshootLeft={false}
      overshootRight={false}
      onSwipeableOpen={handleSwipeableOpen}
    >
      <View style={styles.row}>
        <View style={styles.topLine}>
          <TextInput
            value={task.text}
            onChangeText={(text) => onChange({ ...task, text })}
            placeholder="What do you want to get done?"
            placeholderTextColor={COLORS.faint}
            style={styles.input}
          />
          <Pressable onPress={onRemove} hitSlop={8} style={styles.removeBtn}>
            <Text style={styles.removeText}>×</Text>
          </Pressable>
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.metaText}>Added {task.createdAt}</Text>
          {task.carriedFrom && (
            <View style={styles.carriedBadge}>
              <Text style={styles.carriedText}>⏪ carried from {formatShortDate(task.carriedFrom)}</Text>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <SegmentedControl
            value={task.category}
            onChange={(category) => onChange({ ...task, category })}
            options={CATEGORY_ORDER.map((c) => ({
              value: c,
              label: CATEGORY_META[c].label,
              icon: CATEGORY_META[c].icon,
              text: "#4f6f8f",
              bg: "#e9f0f6",
              border: "#cddcea",
            }))}
          />
        </View>

        <View style={styles.section}>
          <ProgressSlider value={task.progress} onChange={(progress) => onChange({ ...task, progress })} />
        </View>
      </View>
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  row: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.cardAlt,
    borderRadius: 12,
    padding: 10,
  },
  topLine: {
    flexDirection: "row",
    alignItems: "center",
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
    paddingVertical: 4,
  },
  removeBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  removeText: {
    fontSize: 18,
    color: COLORS.faint,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 2,
    marginBottom: 8,
  },
  metaText: {
    fontSize: 11,
    color: COLORS.faint,
  },
  carriedBadge: {
    backgroundColor: COLORS.accentBg,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  carriedText: {
    fontSize: 11,
    color: COLORS.accent,
  },
  section: {
    marginTop: 8,
  },
  completeAction: {
    width: 90,
    marginVertical: 2,
    borderRadius: 12,
    backgroundColor: "#3f7a56",
    alignItems: "center",
    justifyContent: "center",
  },
  deleteAction: {
    width: 90,
    marginVertical: 2,
    borderRadius: 12,
    backgroundColor: "#b3432f",
    alignItems: "center",
    justifyContent: "center",
  },
  actionText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "700",
  },
});