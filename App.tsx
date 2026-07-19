import "react-native-gesture-handler";
import React from "react";
import { StatusBar } from "react-native";

import { RootNavigator } from "./src/navigation/RootNavigator";

/* ------------------------------------------------------------------ *
 *  STEP 2 — App.tsx now just mounts the tab navigator. All real
 *  content lives in src/screens/*.tsx from here on.
 * ------------------------------------------------------------------ */

export default function App() {
  return (
    <>
      <StatusBar barStyle="dark-content" />
      <RootNavigator />
    </>
  );
}