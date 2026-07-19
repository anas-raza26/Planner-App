import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { COLORS } from "../core/constants";

/* ------------------------------------------------------------------ *
 *  Error boundaries have to be class components — React doesn't have
 *  a hook equivalent (yet). This is the ONLY class component in the
 *  app; everything else stays function components + hooks.
 *
 *  What this fixes: without it, a single bad record (like the
 *  missing-goalType crash) throws during render and takes the ENTIRE
 *  app down — every tab, not just the one with the bad data. Wrapping
 *  each tab's screen in its own boundary means a problem on Goals
 *  can't also kill Today, Schedule, etc.
 *
 *  "Try again" just resets this boundary's state and re-renders its
 *  children — it won't fix bad underlying data by itself, but it
 *  recovers from transient errors, and works together with the kind
 *  of defensive normalization we added in goals.ts (which fixes the
 *  data itself, on load).
 * ------------------------------------------------------------------ */

interface Props {
  children: React.ReactNode;
  label?: string; // which screen, shown in the fallback message
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // No crash-reporting service wired up — this at least keeps the
    // error visible in the Metro/device console instead of vanishing
    // silently along with the crash.
    console.error(`[ErrorBoundary${this.props.label ? `: ${this.props.label}` : ""}]`, error, info.componentStack);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <Text style={styles.icon}>⚠️</Text>
          <Text style={styles.title}>Something went wrong{this.props.label ? ` on ${this.props.label}` : ""}</Text>
          <Text style={styles.message}>{this.state.error?.message || "An unexpected error occurred."}</Text>
          <Text style={styles.hint}>
            Your data is still saved — this screen just hit a snag rendering it. Try again, or switch tabs; the rest
            of the app is unaffected.
          </Text>
          <Pressable onPress={this.handleRetry} style={styles.button}>
            <Text style={styles.buttonText}>Try again</Text>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  icon: {
    fontSize: 36,
    marginBottom: 10,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.text,
    textAlign: "center",
    marginBottom: 8,
  },
  message: {
    fontSize: 12.5,
    color: "#b3432f",
    textAlign: "center",
    backgroundColor: "#fdeceb",
    borderWidth: 1,
    borderColor: "#f3cdc7",
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  hint: {
    fontSize: 12,
    color: COLORS.muted,
    textAlign: "center",
    marginBottom: 18,
  },
  button: {
    backgroundColor: COLORS.text,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  buttonText: {
    color: "#fdf6ee",
    fontSize: 14,
    fontWeight: "600",
  },
});