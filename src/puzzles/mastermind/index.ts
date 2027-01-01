import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { mastermindInfo } from "./info.ts";
import type { MastermindData, MastermindMove, MastermindState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { mastermindRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const mastermind: PuzzleType<MastermindData, MastermindState, MastermindMove> = {
  ...mastermindRules,
  ...mastermindInfo,
  controls: { moves: false },
  problems,
  themeParts: { board: "eiPartBoard", line: "eiPartLine", figure: "mmPartFigure", accent: "mmPartAccent", fixed: "eiPartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { mastermind as type };
export { mastermindExamples as examples } from "./examples.ts";
