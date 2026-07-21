import React, { useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, Text } from "react-native";

import { COLORS } from "../core/constants";

/* ------------------------------------------------------------------ *
 *  A floating bar at the bottom of the screen: "<message> — UNDO",
 *  auto-dismissing after a few seconds. Faster than a confirm dialog
 *  for reversible actions (delete a task, clear today) — you're not
 *  interrupted before acting, just given a brief window to reverse it
 *  after. Only one toast is shown at a time; triggering a new one
 *  while an older one is still up replaces it (and its undo).
 * ------------------------------------------------------------------ */

interface Props {
  visible: boolean;
  message: string;
  onUndo: () => void;
  onDismiss: () => void;
  durationMs?: number;
}

export function UndoToast({ visible, message, onUndo, onDismiss, durationMs = 4000 }: Props) {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    opacity.setValue(0);
    Animated.timing(opacity, { toValue: 1, duration: 150, useNativeDriver: true }).start();

    const timer = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 150, useNativeDriver: true }).start(() => onDismiss());
    }, durationMs);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, message]); // re-arms the timer whenever a NEW message appears

  if (!visible) return null;

  return (
    <Animated.View style={[styles.container, { opacity }]} pointerEvents="box-none">
      <Text style={styles.message} numberOfLines={2}>
        {message}
      </Text>
      <Pressable
        onPress={() => {
          onUndo();
          onDismiss();
        }}
        hitSlop={10}
        style={styles.undoBtn}
      >
        <Text style={styles.undoText}>UNDO</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 20,
    backgroundColor: COLORS.text,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  message: {
    flex: 1,
    color: "#fdf6ee",
    fontSize: 13,
    marginRight: 14,
  },
  undoBtn: {
    paddingVertical: 2,
  },
  undoText: {
    color: "#ffb37a",
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
});