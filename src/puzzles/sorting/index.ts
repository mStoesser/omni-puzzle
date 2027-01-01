import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { sortingInfo } from "./info.ts";
import type { SortingData, SortingMove, SortingState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { sortingRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const sorting: PuzzleType<SortingData, SortingState, SortingMove> = {
  ...sortingRules,
  ...sortingInfo,
  // Taking back a wrong try would make guessing free.
  controls: { undo: false },
  problems,
  themeParts: { board: "soPartBoard", line: "soPartLine", figure: "soPartFigure", accent: "soPartAccent", done: "soPartDone", fixed: "soPartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { sorting as type };
export { sortingExamples as examples } from "./examples.ts";
