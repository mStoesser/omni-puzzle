import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { quizInfo } from "./info.ts";
import type { QuizData, QuizMove, QuizState } from "./logic.ts";
import { renderPlay } from "./render.ts";
import { quizRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const quiz: PuzzleType<QuizData, QuizState, QuizMove> = {
  ...quizRules,
  ...quizInfo,
  // Taking back an answer after seeing the feedback would make the quiz pointless.
  controls: { undo: false, moves: false },
  problems,
  tutorial,
  renderPlay,
  renderEditor,
};

// What src/puzzles/index.ts loads on demand.
export { quiz as type };
export { quizExamples as examples } from "./examples.ts";
