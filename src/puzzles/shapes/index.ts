import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { shapesInfo } from "./info.ts";
import type { ShapesData, ShapesMove, ShapesState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { shapesRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const shapes: PuzzleType<ShapesData, ShapesState, ShapesMove> = {
  ...shapesRules,
  ...shapesInfo,
  controls: { moves: false },
  problems,
  themeParts: { board: "shPartBoard", line: "shPartLine", piece: "shPartPiece", accent: "shPartAccent" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { shapes as type };
export { shapesExamples as examples } from "./examples.ts";
