import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const quizInfo: PuzzleTypeInfo = {
  id: "quiz",
  name: "quizName",
  description: "quizDescription",
  group: "words",
  icon: svg`<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>`,
  color: { dark: "#B9A2FF", light: "#6D4ED6" },
};
