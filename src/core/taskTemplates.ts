import { TaskTemplate } from "./types";
import { getJSON, setJSON } from "./storage";

export const TASK_TEMPLATES_KEY = "daily-planner:task-templates";

export async function loadTaskTemplates(): Promise<TaskTemplate[]> {
  const data = await getJSON<TaskTemplate[]>(TASK_TEMPLATES_KEY);
  return Array.isArray(data) ? data : [];
}

export async function saveTaskTemplates(templates: TaskTemplate[]): Promise<void> {
  await setJSON(TASK_TEMPLATES_KEY, templates);
}