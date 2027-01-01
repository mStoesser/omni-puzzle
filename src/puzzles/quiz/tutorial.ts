import type { PuzzleLang } from "../../core/types.ts";
import type { Tutorial } from "../../core/tutorial.ts";
import { choiceHash } from "./logic.ts";
import type { QuizData, QuizMove } from "./logic.ts";

const QUESTION = {
  de: { text: "Welches Tier kann fliegen?", options: ["Hund", "Spatz", "Katze"] },
  en: { text: "Which animal can fly?", options: ["Dog", "Sparrow", "Cat"] },
};
const NUMBER = { de: "Wie viele Tage hat eine Woche?", en: "How many days does a week have?" };

export const tutorial = (lang: PuzzleLang): Tutorial<QuizData, QuizMove> => ({
  data: {
    passPercent: 50,
    questions: [
      { kind: "single", id: "a", ...QUESTION[lang], answer: choiceHash("a", [1]) },
      { kind: "number", id: "b", text: NUMBER[lang], value: 7, tolerance: 0 },
    ],
  },
  steps: [{ text: "tuQuiz1", moves: 2 }, { text: "tuQuiz2" }],
  solution: [
    { type: "answer", answer: { kind: "single", choice: 1 } },
    { type: "answer", answer: { kind: "number", value: 7 } },
    { type: "next" },
  ],
});
