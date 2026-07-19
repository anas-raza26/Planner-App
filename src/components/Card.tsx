import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { COLORS } from "../core/constants";

/* ------------------------------------------------------------------ *
 *  Web repeated this className on every section:
 *    "rounded-2xl bg-white/80 backdrop-blur-sm shadow-sm border
 *     border-[#e7ded4] p-5 sm:p-6"
 *  Native has no className, so that becomes one shared StyleSheet,
 *  used via this wrapper component everywhere a "card" is needed.
 * ------------------------------------------------------------------ */

interface Props {
  icon?: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function Card({ icon, title, subtitle, children }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        {icon && (
          <View style={styles.iconCircle}>
            <Text style={styles.icon}>{icon}</Text>
          </View>
        )}
        <View style={styles.headerText}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#f3ece1",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  icon: {
    fontSize: 16,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 17,
    fontWeight: "600",
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 11,
    color: COLORS.faint,
    marginTop: 1,
  },
});