import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { crosswordInfo } from "./info.ts";
import type { CrosswordData, CrosswordMove, CrosswordState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { crosswordRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const crossword: PuzzleType<CrosswordData, CrosswordState, CrosswordMove> = {
  ...crosswordRules,
  ...crosswordInfo,
  controls: { moves: false },
  problems,
  themeParts: { board: "cwPartBoard", line: "cwPartLine", wall: "cwPartWall", figure: "cwPartFigure", accent: "cwPartAccent", target: "cwPartTarget" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { crossword as type };
export { crosswordExamples as examples } from "./examples.ts";
