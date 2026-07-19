import React, { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { Weekday } from "../core/types";
import { WEEKDAY_ORDER, WEEKDAY_META } from "../core/weeklySchedule";
import { COLORS } from "../core/constants";

interface Props {
  visible: boolean;
  sourceDay: Weekday | null;
  blockLabel: string;
  onClose: () => void;
  onConfirm: (days: Weekday[]) => void;
}

/** "Copy to which day(s)?" — tap individual days, or "Every other day"
 *  to select them all at once, then confirm. Multi-select by design,
 *  so one tap can cover "copy to the whole week" or any custom subset. */
export function CopyToDaysModal({ visible, sourceDay, blockLabel, onClose, onConfirm }: Props) {
  const [selected, setSelected] = useState<Set<Weekday>>(new Set());

  useEffect(() => {
    if (visible) setSelected(new Set()); // fresh each time it opens
  }, [visible]);

  if (!sourceDay) return null;

  const otherDays = WEEKDAY_ORDER.filter((d) => d !== sourceDay);
  const allSelected = selected.size === otherDays.length;

  const toggleDay = (day: Weekday) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(day)) next.delete(day);
      else next.add(day);
      return next;
    });
  };

  const toggleAll = () => {
    setSelected(allSelected ? new Set() : new Set(otherDays));
  };

  const handleConfirm = () => {
    if (selected.size === 0) return;
    onConfirm(Array.from(selected));
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>Copy to which day(s)?</Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            "{blockLabel || "(untitled)"}" from {WEEKDAY_META[sourceDay].label}
          </Text>

          <Pressable onPress={toggleAll} style={styles.everyDayBtn}>
            <Text style={styles.everyDayBtnText}>{allSelected ? "Deselect all" : "Every other day"}</Text>
          </Pressable>

          <View style={styles.dayGrid}>
            {otherDays.map((day) => {
              const active = selected.has(day);
              return (
                <Pressable key={day} onPress={() => toggleDay(day)} style={[styles.dayChip, active && styles.dayChipActive]}>
                  <Text style={[styles.dayChipText, active && styles.dayChipTextActive]}>{WEEKDAY_META[day].short}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.actionsRow}>
            <Pressable onPress={onClose} style={styles.cancelBtn}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={handleConfirm}
              disabled={selected.size === 0}
              style={[styles.confirmBtn, selected.size === 0 && styles.confirmBtnDisabled]}
            >
              <Text style={styles.confirmBtnText}>Copy{selected.size > 0 ? ` (${selected.size})` : ""}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(43,38,32,0.45)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 20,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 4,
    marginBottom: 14,
  },
  everyDayBtn: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: COLORS.aiBorder,
    backgroundColor: COLORS.aiBg,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 12,
  },
  everyDayBtnText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.ai,
  },
  dayGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 18,
  },
  dayChip: {
    width: 52,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
  },
  dayChipActive: {
    backgroundColor: COLORS.accentBg,
    borderColor: COLORS.accent,
  },
  dayChipText: {
    fontSize: 12.5,
    fontWeight: "500",
    color: COLORS.muted,
  },
  dayChipTextActive: {
    color: COLORS.accent,
    fontWeight: "700",
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: "center",
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.muted,
  },
  confirmBtn: {
    flex: 1,
    backgroundColor: COLORS.accent,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: "center",
  },
  confirmBtnDisabled: {
    opacity: 0.5,
  },
  confirmBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#ffffff",
  },
});