import { TaskCategory, TaskStatus } from "./types";

/* ------------------------------------------------------------------ *
 *  Category + status metadata — identical to the web app.
 *  Colors are the same hex values used there, so the mobile app keeps
 *  the same visual language.
 * ------------------------------------------------------------------ */

export const CATEGORY_META: Record<TaskCategory, { label: string; icon: string }> = {
  study: { label: "Study", icon: "📚" },
  physical: { label: "Physical", icon: "🏃" },
  other: { label: "Other", icon: "🔧" },
};
export const CATEGORY_ORDER: TaskCategory[] = ["study", "physical", "other"];

export const STATUS_META: Record<TaskStatus, { label: string; text: string; bg: string; border: string }> = {
  remaining: { label: "Remains", text: "#8a7f70", bg: "#f3ece1", border: "#e7ded4" },
  started: { label: "Started", text: "#4f6f8f", bg: "#e9f0f6", border: "#cddcea" },
  half: { label: "Half-finished", text: "#a15c2e", bg: "#fff3e9", border: "#f0dcc4" },
  completed: { label: "Completed", text: "#3f7a56", bg: "#eef6f0", border: "#cfe6d6" },
};
export const STATUS_ORDER: TaskStatus[] = ["remaining", "started", "half", "completed"];

/** Maps a 0–100 slider value to one of the four status buckets. */
export function getStatus(progress: number): TaskStatus {
  if (progress <= 0) return "remaining";
  if (progress < 50) return "started";
  if (progress < 100) return "half";
  return "completed";
}

/* App-wide colors used across screens, pulled out so every screen
   matches without repeating hex codes. */
export const COLORS = {
  bg: "#fdf6ee",
  card: "#ffffff",
  cardAlt: "#fffdfa",
  border: "#e7ded4",
  text: "#2b2620",
  muted: "#8a7f70",
  faint: "#b9ac98",
  accent: "#a15c2e",
  accentBg: "#fff3e9",
  accentBorder: "#f0dcc4",
  ai: "#5b4e9c",
  aiBg: "#ece7fb",
  aiBorder: "#ddd4f2",
};