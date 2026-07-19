import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

/* ------------------------------------------------------------------ *
 *  Same idea as the web SegmentedControl: a row of pill buttons where
 *  one is "active". Web used <button onClick>; native uses <Pressable
 *  onPress>. Colors are passed in per-option, same as before.
 * ------------------------------------------------------------------ */

interface Option<T extends string> {
  value: T;
  label: string;
  icon?: string;
  text: string;
  bg: string;
  border: string;
}

interface Props<T extends string> {
  value: T;
  options: Option<T>[];
  onChange: (v: T) => void;
}

export function SegmentedControl<T extends string>({ value, options, onChange }: Props<T>) {
  return (
    <View style={styles.row}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={[
              styles.pill,
              { borderColor: active ? opt.border : "#e7ded4", backgroundColor: active ? opt.bg : "transparent" },
            ]}
          >
            <Text style={[styles.label, { color: active ? opt.text : "#a89d8c" }]}>
              {opt.icon ? `${opt.icon} ` : ""}
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  pill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: "500",
  },
});