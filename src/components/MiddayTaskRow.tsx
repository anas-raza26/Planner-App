import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { Task } from "../core/types";
import { CATEGORY_META, COLORS } from "../core/constants";
import { ProgressSlider } from "./ProgressSlider";

interface Props {
  task: Task;
  onChange: (next: Task) => void;
}

export function MiddayTaskRow({ task, onChange }: Props) {
  return (
    <View style={styles.row}>
      <Text style={styles.text}>
        {CATEGORY_META[task.category].icon} {task.text}
      </Text>
      <ProgressSlider value={task.progress} onChange={(progress) => onChange({ ...task, progress })} />
    </View>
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
  text: {
    fontSize: 14,
    color: COLORS.text,
    marginBottom: 8,
  },
});