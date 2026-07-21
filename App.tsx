import "react-native-gesture-handler"; // must be the very first import

import React from "react";
import { StatusBar } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { RootNavigator } from "./src/navigation/RootNavigator";

/* ------------------------------------------------------------------ *
 *  App.tsx mounts the tab navigator. All real content lives in
 *  src/screens/*.tsx from here on.
 *
 *  GestureHandlerRootView wrapping everything is required (not
 *  optional) by react-native-gesture-handler — without it, gestures
 *  like the swipe-to-complete/delete task rows silently don't work.
 * ------------------------------------------------------------------ */

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar barStyle="dark-content" />
      <RootNavigator />
    </GestureHandlerRootView>
  );
}