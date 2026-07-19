import React from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { ScheduleBlock } from "../core/types";
import { COLORS } from "../core/constants";
import { TimeField } from "./TimeField";

interface Props {
  block: ScheduleBlock;
  onChange: (next: ScheduleBlock) => void;
  onRemove: () => void;
}

export function ScheduleBlockRow({ block, onChange, onRemove }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.timeLine}>
        <TimeField value={block.start} onChange={(start) => onChange({ ...block, start })} />
        <Text style={styles.dash}>–</Text>
        <TimeField value={block.end} onChange={(end) => onChange({ ...block, end })} />
        <Pressable onPress={onRemove} hitSlop={8} style={styles.removeBtn}>
          <Text style={styles.removeText}>×</Text>
        </Pressable>
      </View>
      <TextInput
        value={block.label}
        onChangeText={(label) => onChange({ ...block, label })}
        placeholder="What's happening in this block?"
        placeholderTextColor={COLORS.faint}
        style={styles.labelInput}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 10,
  },
  timeLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  dash: {
    color: COLORS.faint,
  },
  removeBtn: {
    marginLeft: "auto",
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
  labelInput: {
    fontSize: 14,
    color: COLORS.text,
    paddingVertical: 2,
  },
});