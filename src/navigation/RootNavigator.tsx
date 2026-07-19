import React from "react";
import { Text } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import TodayScreen from "../screens/TodayScreen";
import ScheduleScreen from "../screens/ScheduleScreen";
import WeekScreen from "../screens/WeekScreen";
import FreeTimeScreen from "../screens/FreeTimeScreen";
import GoalsScreen from "../screens/GoalsScreen";
import ReviewScreen from "../screens/ReviewScreen";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { COLORS } from "../core/constants";

/* ------------------------------------------------------------------ *
 *  The web app's sidebar (Day Schedule / Week View / Goals) doesn't
 *  translate to mobile — sidebars aren't a native phone pattern. This
 *  bottom tab bar is the standard replacement: one tab per major
 *  section, always visible, one tap to switch.
 *
 *  Simple emoji are used as icons here (zero extra dependency). Swap
 *  in @expo/vector-icons later if you want a more polished look.
 *
 *  Six tabs now (Free Time added) — labels are shrunk slightly via
 *  tabBarLabelStyle so they all fit comfortably on a normal phone
 *  width without wrapping or truncating.
 *
 *  Each screen is wrapped in its own ErrorBoundary (via the `children`
 *  render-prop form instead of `component=`), so a crash on one tab
 *  can't take down the other five.
 * ------------------------------------------------------------------ */

const Tab = createBottomTabNavigator();

const TAB_ICON: Record<string, string> = {
  Today: "☀️",
  Schedule: "🕐",
  Week: "📆",
  Free: "🟩",
  Goals: "🎯",
  Review: "🗓️",
};

export function RootNavigator() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: COLORS.accent,
          tabBarInactiveTintColor: COLORS.faint,
          tabBarStyle: { backgroundColor: COLORS.card, borderTopColor: COLORS.border },
          tabBarLabelStyle: { fontSize: 10 },
          tabBarIcon: () => <Text style={{ fontSize: 16 }}>{TAB_ICON[route.name]}</Text>,
        })}
      >
        <Tab.Screen name="Today">
          {() => (
            <ErrorBoundary label="Today">
              <TodayScreen />
            </ErrorBoundary>
          )}
        </Tab.Screen>
        <Tab.Screen name="Schedule">
          {() => (
            <ErrorBoundary label="Schedule">
              <ScheduleScreen />
            </ErrorBoundary>
          )}
        </Tab.Screen>
        <Tab.Screen name="Week">
          {() => (
            <ErrorBoundary label="Week">
              <WeekScreen />
            </ErrorBoundary>
          )}
        </Tab.Screen>
        <Tab.Screen name="Free" options={{ title: "Free Time" }}>
          {() => (
            <ErrorBoundary label="Free Time">
              <FreeTimeScreen />
            </ErrorBoundary>
          )}
        </Tab.Screen>
        <Tab.Screen name="Goals">
          {() => (
            <ErrorBoundary label="Goals">
              <GoalsScreen />
            </ErrorBoundary>
          )}
        </Tab.Screen>
        <Tab.Screen name="Review">
          {() => (
            <ErrorBoundary label="Review">
              <ReviewScreen />
            </ErrorBoundary>
          )}
        </Tab.Screen>
      </Tab.Navigator>
    </NavigationContainer>
  );
}