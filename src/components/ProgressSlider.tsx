import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Slider from "@react-native-community/slider";

import { getStatus, STATUS_META } from "../core/constants";

/* ------------------------------------------------------------------ *
 *  Web used <input type="range">. React Native has no built-in slider,
 *  so this uses @react-native-community/slider — install with:
 *    npx expo install @react-native-community/slider
 *
 *  Behavior is identical to the web version: dragging updates a 0–100
 *  value, and the label/color above it is derived from getStatus().
 * ------------------------------------------------------------------ */

interface Props {
  value: number;
  onChange: (v: number) => void;
}

export function ProgressSlider({ value, onChange }: Props) {
  const status = getStatus(value);
  const meta = STATUS_META[status];

  return (
    <View>
      <View style={styles.headerRow}>
        <View style={[styles.badge, { backgroundColor: meta.bg, borderColor: meta.border }]}>
          <Text style={[styles.badgeText, { color: meta.text }]}>{meta.label}</Text>
        </View>
        <Text style={styles.percent}>{value}%</Text>
      </View>
      <Slider
        minimumValue={0}
        maximumValue={100}
        step={5}
        value={value}
        onValueChange={onChange}
        minimumTrackTintColor={meta.text}
        maximumTrackTintColor="#e7ded4"
        thumbTintColor={meta.text}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 2,
  },
  badge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "500",
  },
  percent: {
    fontSize: 12,
    color: "#8a7f70",
  },
});