import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { einsteinInfo } from "./info.ts";
import type { EinsteinData, EinsteinMove, EinsteinState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { einsteinRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const einstein: PuzzleType<EinsteinData, EinsteinState, EinsteinMove> = {
  ...einsteinRules,
  ...einsteinInfo,
  controls: { moves: false },
  problems,
  themeParts: { board: "eiPartBoard", line: "eiPartLine", figure: "eiPartFigure", accent: "eiPartAccent", fixed: "eiPartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { einstein as type };
export { einsteinExamples as examples } from "./examples.ts";
