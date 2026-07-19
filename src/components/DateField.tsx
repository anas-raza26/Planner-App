import React, { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";

import { toDateKey } from "../core/dateHelpers";
import { COLORS } from "../core/constants";

/* ------------------------------------------------------------------ *
 *  Same pattern as TimeField, but mode="date" instead of mode="time".
 *  Web used <input type="date">. Value in/out is still a plain
 *  "YYYY-MM-DD" string — matches every date key used elsewhere in
 *  the app (DailyPlan.date, Goal.dueDate, etc).
 * ------------------------------------------------------------------ */

interface Props {
  value: string; // "YYYY-MM-DD" or ""
  onChange: (value: string) => void;
  minimumDate?: Date;
  placeholder?: string;
}

export function DateField({ value, onChange, minimumDate, placeholder = "Select date" }: Props) {
  const [show, setShow] = useState(false);

  const handleChange = (_event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === "android") setShow(false);
    if (selected) onChange(toDateKey(selected));
  };

  return (
    <View>
      <Pressable onPress={() => setShow(true)} style={styles.button}>
        <Text style={[styles.text, !value && styles.placeholder]}>{value || placeholder}</Text>
      </Pressable>
      {show && (
        <DateTimePicker
          value={value ? new Date(value + "T00:00:00") : new Date()}
          mode="date"
          display={Platform.OS === "ios" ? "inline" : "default"}
          minimumDate={minimumDate}
          onChange={handleChange}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  text: {
    fontSize: 14,
    color: COLORS.text,
  },
  placeholder: {
    color: COLORS.faint,
  },
});