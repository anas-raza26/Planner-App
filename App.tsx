import "react-native-gesture-handler";
import React, { useEffect } from "react";
import { StatusBar } from "react-native";

import { RootNavigator } from "./src/navigation/RootNavigator";
import {
  requestNotificationPermission,
  rescheduleGoalReminder,
  loadReminderTime,
} from "./src/core/notifications";
import { loadGoals } from "./src/core/goals";

/* ------------------------------------------------------------------ *
 *  App.tsx — mounts the navigator and ensures daily goal reminders
 *  are scheduled on every app start.
 * ------------------------------------------------------------------ */

export default function App() {
  // Schedule the daily reminder once when the app launches
  useEffect(() => {
    (async () => {
      try {
        const granted = await requestNotificationPermission();
        if (!granted) return;

        const [time, goals] = await Promise.all([loadReminderTime(), loadGoals()]);
        await rescheduleGoalReminder(time, goals);
      } catch (err) {
        // In development, it's fine to just log; in production you might
        // want to handle this more gracefully.
        console.warn("Failed to schedule goal reminder on app start:", err);
      }
    })();
  }, []);

  return (
    <>
      <StatusBar barStyle="dark-content" />
      <RootNavigator />
    </>
  );
}