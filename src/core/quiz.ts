import { QuizQuestion } from "./types";
import { makeId } from "./dateHelpers";
import { loadAllArchivedPlans } from "./planLogic";

/* ------------------------------------------------------------------ *
 *  Rule-based stand-in for a real model call — identical to the web
 *  version. generateQuizPaper() is pure (no storage), so it didn't
 *  need any changes at all. getAllStudyTopics() reads every saved
 *  plan, so it became async.
 * ------------------------------------------------------------------ */

const QUESTION_TEMPLATES: ((topic: string) => string)[] = [
  (t) => `Explain the key concept of "${t}" in your own words.`,
  (t) => `List two important points related to "${t}".`,
  (t) => `Give one real-world example connected to "${t}".`,
  (t) => `What is one common mistake people make with "${t}", and how would you avoid it?`,
];

export function generateQuizPaper(topics: string[]): QuizQuestion[] {
  const questions: QuizQuestion[] = [];
  topics.forEach((topic, i) => {
    const first = QUESTION_TEMPLATES[i % QUESTION_TEMPLATES.length];
    const second = QUESTION_TEMPLATES[(i + 1) % QUESTION_TEMPLATES.length];
    questions.push({ id: makeId("q"), topic, question: first(topic) });
    questions.push({ id: makeId("q"), topic, question: second(topic) });
  });
  return questions;
}

export async function getAllStudyTopics(): Promise<string[]> {
  const plans = await loadAllArchivedPlans();
  const seen = new Set<string>();
  plans.forEach((plan) => {
    plan.tasks.forEach((t) => {
      if (t.category === "study" && t.text.trim()) seen.add(t.text.trim());
    });
  });
  return Array.from(seen);
}