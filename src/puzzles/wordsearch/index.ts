import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { wordSearchInfo } from "./info.ts";
import type { WordSearchData, WordSearchMove, WordSearchState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { wordSearchRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const wordSearch: PuzzleType<WordSearchData, WordSearchState, WordSearchMove> = {
  ...wordSearchRules,
  ...wordSearchInfo,
  controls: { moves: false },
  problems,
  themeParts: { board: "wfPartBoard", figure: "wfPartFigure", accent: "wfPartAccent" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { wordSearch as type };
export { wordSearchExamples as examples } from "./examples.ts";
