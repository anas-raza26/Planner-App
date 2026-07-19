import React, { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";

import { COLORS } from "../core/constants";

/* ------------------------------------------------------------------ *
 *  Web used <input type="time" value="07:00">. There's no equivalent
 *  native HTML input, so this wraps @react-native-community/datetimepicker:
 *
 *    npx expo install @react-native-community/datetimepicker
 *
 *  We still store/pass the value around as a "HH:MM" string everywhere
 *  else in the app (ScheduleBlock.start / .end are unchanged strings)
 *  — this component just converts to/from a Date object at the edges,
 *  right when the native picker needs one.
 * ------------------------------------------------------------------ */

function timeStringToDate(time: string): Date {
  const [h, m] = time.split(":").map(Number);
  const d = new Date();
  d.setHours(h || 0, m || 0, 0, 0);
  return d;
}

function dateToTimeString(d: Date): string {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

interface Props {
  value: string; // "HH:MM"
  onChange: (value: string) => void;
}

export function TimeField({ value, onChange }: Props) {
  const [show, setShow] = useState(false);

  const handleChange = (_event: DateTimePickerEvent, selected?: Date) => {
    // Android closes the dialog itself after a pick; iOS shows an
    // inline spinner that should stay open until the user taps away.
    if (Platform.OS === "android") setShow(false);
    if (selected) onChange(dateToTimeString(selected));
  };

  return (
    <View>
      <Pressable onPress={() => setShow(true)} style={styles.button}>
        <Text style={styles.text}>{value}</Text>
      </Pressable>
      {show && (
        <DateTimePicker
          value={timeStringToDate(value)}
          mode="time"
          is24Hour
          display={Platform.OS === "ios" ? "spinner" : "default"}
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
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  text: {
    fontSize: 14,
    color: COLORS.text,
  },
});