import React from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { WeeklyScheduleBlock } from "../core/types";
import { COLORS } from "../core/constants";
import { TimeField } from "./TimeField";

interface Props {
  block: WeeklyScheduleBlock;
  onChange: (next: WeeklyScheduleBlock) => void;
  onRemove: () => void;
  onCopy: () => void;
}

const REMINDER_OPTIONS: { label: string; minutes: number | null }[] = [
  { label: "Off", minutes: null },
  { label: "5m", minutes: 5 },
  { label: "10m", minutes: 10 },
  { label: "15m", minutes: 15 },
  { label: "30m", minutes: 30 },
];

export function WeeklyBlockRow({ block, onChange, onRemove, onCopy }: Props) {
  const currentReminder = block.reminderMinutesBefore ?? null;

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
        placeholder="Class / commitment name"
        placeholderTextColor={COLORS.faint}
        style={styles.labelInput}
      />

      <View style={styles.reminderRow}>
        <Text style={styles.reminderLabel}>🔔</Text>
        {REMINDER_OPTIONS.map((opt) => {
          const active = currentReminder === opt.minutes;
          return (
            <Pressable
              key={opt.label}
              onPress={() => onChange({ ...block, reminderMinutesBefore: opt.minutes })}
              style={[styles.reminderPill, active && styles.reminderPillActive]}
            >
              <Text style={[styles.reminderPillText, active && styles.reminderPillTextActive]}>{opt.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable onPress={onCopy} style={styles.copyBtn}>
        <Text style={styles.copyBtnText}>Copy</Text>
      </Pressable>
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
    marginBottom: 8,
  },
  reminderRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  reminderLabel: {
    fontSize: 12,
    marginRight: 2,
  },
  reminderPill: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  reminderPillActive: {
    backgroundColor: COLORS.accentBg,
    borderColor: COLORS.accentBorder,
  },
  reminderPillText: {
    fontSize: 11,
    color: COLORS.muted,
    fontWeight: "500",
  },
  reminderPillTextActive: {
    color: COLORS.accent,
    fontWeight: "700",
  },
  copyBtn: {
    marginTop: 8,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: COLORS.aiBorder,
    backgroundColor: COLORS.aiBg,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  copyBtnText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: COLORS.ai,
  },
});